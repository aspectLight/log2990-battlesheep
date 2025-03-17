import { DEFAULT_MAX_LISTENERS } from '@app/modules/live-session/constants/event-bus.constants';
import { GameEventType, PlayerEventType } from '@app/modules/live-session/events/event-types';
import { Attribute } from '@common/enums/attribute.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { EventEmitter } from 'events';
import { Subject, Subscription } from 'rxjs';
import { EventBusService } from './event-bus.service';

// We'll use a simple event type/payload for testing instead of importing complex types
enum TestEventType {
    TestEvent = 'TEST',
    Other = 'OTHER',
}

describe('EventBusService', () => {
    let service: EventBusService;
    let eventSubjectMock: Subject<unknown>;
    let subscriptionsMap: Map<string, Subscription[]>;
    let loggerSpy: jest.SpyInstance;
    let debugSpy: jest.SpyInstance;

    // Test data
    const TEST_CHANNEL_ID = 'test-channel';
    const TEST_DATA = 'test-data';
    const TEST_PLAYER_ID = 'test-player';
    const CUSTOM_MAX_LISTENERS = 50;

    beforeEach(async () => {
        // Mock Logger methods
        loggerSpy = jest.spyOn(Logger.prototype, 'log').mockImplementation(() => undefined);
        debugSpy = jest.spyOn(Logger.prototype, 'debug').mockImplementation(() => undefined);
        jest.spyOn(Logger.prototype, 'error').mockImplementation(() => undefined);
        jest.spyOn(Logger.prototype, 'warn').mockImplementation(() => undefined);
        jest.spyOn(Logger.prototype, 'verbose').mockImplementation(() => undefined);

        const module: TestingModule = await Test.createTestingModule({
            providers: [EventBusService],
        }).compile();

        service = module.get<EventBusService>(EventBusService);

        // Setup direct access to the private properties
        eventSubjectMock = new Subject();
        subscriptionsMap = new Map<string, Subscription[]>();

        // Use Reflect to set private properties
        Reflect.set(service, 'eventSubject', eventSubjectMock);
        Reflect.set(service, 'subscriptions', subscriptionsMap);

        // Mock EventEmitter methods for testing
        jest.spyOn(EventEmitter.prototype, 'setMaxListeners').mockImplementation(() => EventEmitter.prototype);
    });

    afterEach(() => {
        jest.clearAllMocks();
        eventSubjectMock.complete();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('Constructor and Initialization', () => {
        it('should set max listeners during initialization', () => {
            const emitterSpy = jest.spyOn(EventEmitter.prototype, 'setMaxListeners');

            // Create a new instance to trigger constructor
            new EventBusService();

            expect(emitterSpy).toHaveBeenCalledWith(DEFAULT_MAX_LISTENERS);
            expect(loggerSpy).toHaveBeenCalledWith(`Increased event emitter max listeners to ${DEFAULT_MAX_LISTENERS}`);
        });
    });

    describe('setMaxListeners', () => {
        it('should set custom max listeners', () => {
            const emitterSpy = jest.spyOn(EventEmitter.prototype, 'setMaxListeners');

            service.setMaxListeners(CUSTOM_MAX_LISTENERS);

            expect(emitterSpy).toHaveBeenCalledWith(CUSTOM_MAX_LISTENERS);
            expect(loggerSpy).toHaveBeenCalledWith(`Event emitter max listeners set to ${CUSTOM_MAX_LISTENERS}`);
        });
    });

    describe('emit', () => {
        it('should emit events with type and payload', () => {
            // Setup a spy on the eventSubject.next method
            const nextSpy = jest.spyOn(eventSubjectMock, 'next');

            // Create a test event type and payload
            const eventType = PlayerEventType.AttributeUpdated;
            const payload = {
                channelId: TEST_CHANNEL_ID,
                playerId: TEST_PLAYER_ID,
                attributeType: Attribute.Health,
                newValue: 100,
            };

            // Call the emit method directly
            service.emit(eventType, payload);

            // Check that next was called with the correct payload
            expect(nextSpy).toHaveBeenCalledWith({
                type: eventType,
                ...payload,
            });

            // Verify debug logging
            expect(debugSpy).toHaveBeenCalledWith(`Event emitted: ${eventType} for channel ${TEST_CHANNEL_ID}`);
        });
    });

    describe('on', () => {
        it('should subscribe to events and return unsubscribe function', () => {
            const handler = jest.fn();

            // Subscribe to events
            const subscription = service.on(TestEventType.TestEvent as unknown as GameEventType, handler);

            expect(subscription).toBeDefined();
            expect(typeof subscription.unsubscribe).toBe('function');

            // Emit an event and check handler is called
            eventSubjectMock.next({
                type: TestEventType.TestEvent,
                channelId: TEST_CHANNEL_ID,
                data: TEST_DATA,
            });

            expect(handler).toHaveBeenCalledWith({
                type: TestEventType.TestEvent,
                channelId: TEST_CHANNEL_ID,
                data: TEST_DATA,
            });

            // Unsubscribe and verify handler isn't called again
            subscription.unsubscribe();

            eventSubjectMock.next({
                type: TestEventType.TestEvent,
                channelId: TEST_CHANNEL_ID,
                data: 'new data',
            });

            expect(handler).toHaveBeenCalledTimes(1); // Still only called once
        });

        it('should only trigger handlers for matching event type', () => {
            const testHandler = jest.fn();
            const otherHandler = jest.fn();

            service.on(TestEventType.TestEvent as unknown as GameEventType, testHandler);
            service.on(TestEventType.Other as unknown as GameEventType, otherHandler);

            // Emit Test event
            eventSubjectMock.next({
                type: TestEventType.TestEvent,
                channelId: TEST_CHANNEL_ID,
                data: TEST_DATA,
            });

            expect(testHandler).toHaveBeenCalledTimes(1);
            expect(otherHandler).not.toHaveBeenCalled();

            // Emit Other event
            eventSubjectMock.next({
                type: TestEventType.Other,
                channelId: TEST_CHANNEL_ID,
                data: TEST_DATA,
            });

            expect(testHandler).toHaveBeenCalledTimes(1);
            expect(otherHandler).toHaveBeenCalledTimes(1);
        });

        it('should register subscriptions with a key', () => {
            const handler = jest.fn();
            const subscriptionKey = 'test-key';

            // Subscribe with a key
            service.on(TestEventType.TestEvent as unknown as GameEventType, handler, subscriptionKey);

            // Verify the subscription is registered with the key
            expect(subscriptionsMap.has(subscriptionKey)).toBe(true);
            expect(subscriptionsMap.get(subscriptionKey)?.length).toBe(1);
        });

        it('should add multiple subscriptions to the same key', () => {
            const handler1 = jest.fn();
            const handler2 = jest.fn();
            const subscriptionKey = 'test-key';

            // Subscribe twice with the same key
            service.on(TestEventType.TestEvent as unknown as GameEventType, handler1, subscriptionKey);
            service.on(TestEventType.Other as unknown as GameEventType, handler2, subscriptionKey);

            // Verify both subscriptions are registered with the key
            expect(subscriptionsMap.has(subscriptionKey)).toBe(true);
            expect(subscriptionsMap.get(subscriptionKey)?.length).toBe(2);
        });

        it('should handle unsubscribing individual subscriptions with a key', () => {
            const handler1 = jest.fn();
            const handler2 = jest.fn();
            const subscriptionKey = 'test-key';

            // Subscribe twice with the same key
            const sub1 = service.on(TestEventType.TestEvent as unknown as GameEventType, handler1, subscriptionKey);
            service.on(TestEventType.Other as unknown as GameEventType, handler2, subscriptionKey);

            // Unsubscribe one
            sub1.unsubscribe();

            // Verify only one subscription remains
            expect(subscriptionsMap.has(subscriptionKey)).toBe(true);
            expect(subscriptionsMap.get(subscriptionKey)?.length).toBe(1);

            // Emit events to verify
            eventSubjectMock.next({
                type: TestEventType.TestEvent,
                channelId: TEST_CHANNEL_ID,
                data: TEST_DATA,
            });

            eventSubjectMock.next({
                type: TestEventType.Other,
                channelId: TEST_CHANNEL_ID,
                data: TEST_DATA,
            });

            expect(handler1).not.toHaveBeenCalled();
            expect(handler2).toHaveBeenCalledTimes(1);
        });

        it('should remove empty subscription arrays', () => {
            const handler = jest.fn();
            const subscriptionKey = 'test-key';

            // Subscribe with a key
            const sub = service.on(TestEventType.TestEvent as unknown as GameEventType, handler, subscriptionKey);

            // Unsubscribe
            sub.unsubscribe();

            // Verify the subscription key is removed
            expect(subscriptionsMap.has(subscriptionKey)).toBe(false);
        });

        it('should handle the case when subscriptions.get returns undefined', () => {
            // Mock the Map.get method to return undefined
            const originalGet = service['subscriptions'].get;
            service['subscriptions'].get = jest.fn().mockReturnValue(undefined);

            // Try to register a subscription with a key
            const handler = jest.fn();
            const unsubscribe = service.on(TestEventType.TestEvent as unknown as GameEventType, handler, 'testKey');

            // Verify the subscription was created but not added to the map
            expect(service['subscriptions'].get).toHaveBeenCalledWith('testKey');

            // Clean up
            unsubscribe.unsubscribe();
            service['subscriptions'].get = originalGet;
        });
    });

    describe('unsubscribeAll', () => {
        it('should unsubscribe all events with the same key', () => {
            const handler1 = jest.fn();
            const handler2 = jest.fn();
            const handler3 = jest.fn(); // Different key
            const key1 = 'key1';
            const key2 = 'key2';

            service.on(TestEventType.TestEvent as unknown as GameEventType, handler1, key1);
            service.on(TestEventType.Other as unknown as GameEventType, handler2, key1);
            service.on(TestEventType.TestEvent as unknown as GameEventType, handler3, key2);

            // Unsubscribe all with key1
            service.unsubscribeAll(key1);

            // Emit events
            eventSubjectMock.next({
                type: TestEventType.TestEvent,
                channelId: TEST_CHANNEL_ID,
                data: TEST_DATA,
            });

            eventSubjectMock.next({
                type: TestEventType.Other,
                channelId: TEST_CHANNEL_ID,
                data: TEST_DATA,
            });

            expect(handler1).not.toHaveBeenCalled();
            expect(handler2).not.toHaveBeenCalled();
            expect(handler3).toHaveBeenCalledTimes(1);

            // Verify the key1 is removed
            expect(subscriptionsMap.has(key1)).toBe(false);
            expect(subscriptionsMap.has(key2)).toBe(true);

            // Verify logging
            expect(debugSpy).toHaveBeenCalledWith(`Cleaned up all subscriptions for key: ${key1}`);
        });

        it('should do nothing when unsubscribing with non-existent key', () => {
            // This test verifies no error is thrown
            expect(() => service.unsubscribeAll('non-existent-key')).not.toThrow();

            // And no log is made
            expect(debugSpy).not.toHaveBeenCalledWith(expect.stringContaining('Cleaned up all subscriptions for key'));
        });
    });

    describe('onModuleDestroy', () => {
        it('should clean up all subscriptions on module destroy', () => {
            const handler1 = jest.fn();
            const handler2 = jest.fn();
            const key1 = 'key1';
            const key2 = 'key2';

            service.on(TestEventType.TestEvent as unknown as GameEventType, handler1, key1);
            service.on(TestEventType.Other as unknown as GameEventType, handler2, key2);

            // Complete spy for the eventSubject
            const completeSpy = jest.spyOn(eventSubjectMock, 'complete');

            // Call onModuleDestroy
            service.onModuleDestroy();

            // Emit events to verify no handlers are called
            try {
                eventSubjectMock.next({
                    type: TestEventType.TestEvent,
                    channelId: TEST_CHANNEL_ID,
                    data: TEST_DATA,
                });
            } catch (e) {
                // We expect this to throw since eventSubject is completed
            }

            expect(handler1).not.toHaveBeenCalled();
            expect(handler2).not.toHaveBeenCalled();

            // Verify the subscriptions map is cleared
            expect(subscriptionsMap.size).toBe(0);

            // Verify the eventSubject is completed
            expect(completeSpy).toHaveBeenCalled();

            // Verify logging
            expect(loggerSpy).toHaveBeenCalledWith('All event bus subscriptions cleaned up');
        });

        it('should handle onModuleDestroy with no subscriptions', () => {
            // Complete spy for the eventSubject
            const completeSpy = jest.spyOn(eventSubjectMock, 'complete');

            // Call onModuleDestroy with no subscriptions
            service.onModuleDestroy();

            // Verify the eventSubject is completed
            expect(completeSpy).toHaveBeenCalled();

            // Verify logging
            expect(loggerSpy).toHaveBeenCalledWith('All event bus subscriptions cleaned up');
        });
    });
});
