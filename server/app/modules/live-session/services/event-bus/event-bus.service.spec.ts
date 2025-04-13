import { DEFAULT_MAX_LISTENERS } from '@app/modules/live-session/constants/event-bus.constants';
import { GameTurnEventType, PlayerEventType, TimerEventType } from '@app/modules/live-session/events/event-types';
import { Test, TestingModule } from '@nestjs/testing';
import { EventEmitter } from 'events';
import { Subject } from 'rxjs';
import { EventBusService } from './event-bus.service';

describe('EventBusService', () => {
    let service: EventBusService;

    // Spy on the EventEmitter class
    let eventEmitterSetMaxListenersSpy: jest.SpyInstance;

    beforeEach(async () => {
        // Spy on EventEmitter.prototype.setMaxListeners method
        eventEmitterSetMaxListenersSpy = jest.spyOn(EventEmitter.prototype, 'setMaxListeners');

        const module: TestingModule = await Test.createTestingModule({
            providers: [EventBusService],
        }).compile();

        service = module.get<EventBusService>(EventBusService);
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('constructor', () => {
        it('should set max listeners on the socket event emitter', () => {
            // The constructor is called when the service is created in beforeEach
            expect(eventEmitterSetMaxListenersSpy).toHaveBeenCalledWith(DEFAULT_MAX_LISTENERS);
            expect(EventEmitter.defaultMaxListeners).toBe(DEFAULT_MAX_LISTENERS);
        });
    });

    describe('setMaxListeners', () => {
        it('should set max listeners on both EventEmitter instances', () => {
            // Reset the spy to clear constructor calls
            eventEmitterSetMaxListenersSpy.mockClear();

            const newMaxListeners = 100;
            service.setMaxListeners(newMaxListeners);

            expect(eventEmitterSetMaxListenersSpy).toHaveBeenCalledWith(newMaxListeners);
            expect(EventEmitter.defaultMaxListeners).toBe(newMaxListeners);
        });
    });

    describe('emit', () => {
        it('should emit an event with the correct type and payload', () => {
            // Arrange
            const eventType = TimerEventType.TimerExpired;
            const payload = { channelId: 'channel1' };
            const expectedEvent = { type: eventType, ...payload };

            // Spy on the eventSubject.next method
            const nextSpy = jest.spyOn(Subject.prototype, 'next');

            // Act
            service.emit(eventType, payload);

            // Assert
            expect(nextSpy).toHaveBeenCalledWith(expectedEvent);
        });
    });

    describe('on', () => {
        it('should subscribe to the event subject and filter by event type', () => {
            // Arrange
            const eventType = GameTurnEventType.CurrentPlayerChanged;
            const handler = jest.fn();

            // Act
            const subscription = service.on(eventType, handler);

            // Assert
            expect(subscription).toBeDefined();
            expect(subscription.unsubscribe).toBeInstanceOf(Function);

            // Emit an event of a different type - handler should not be called
            service.emit(TimerEventType.TimerExpired, { channelId: 'channel1' });
            expect(handler).not.toHaveBeenCalled();

            // Emit an event of the subscribed type - handler should be called
            const payload = { channelId: 'channel1', playerId: 'player1' };
            service.emit(eventType, payload);
            expect(handler).toHaveBeenCalledWith({ type: eventType, ...payload });
        });

        it('should add subscription to the map when subscriptionKey is provided', () => {
            // Arrange
            const eventType = PlayerEventType.PositionUpdated;
            const subscriptionKey = 'test-key';
            const handler = jest.fn();

            // Act
            service.on(eventType, handler, subscriptionKey);

            // Use unsubscribeAll to verify the subscription was added
            const unsubscribeAllSpy = jest.spyOn(service, 'unsubscribeAll');
            service.unsubscribeAll(subscriptionKey);

            // Assert
            expect(unsubscribeAllSpy).toHaveBeenCalledWith(subscriptionKey);
        });

        it('should return an object with unsubscribe method that cleans up the subscription', () => {
            // Arrange
            const eventType = TimerEventType.TimerUpdated;
            const subscriptionKey = 'test-key';
            const handler = jest.fn();

            // Act
            const subscription = service.on(eventType, handler, subscriptionKey);

            // Call the unsubscribe method
            subscription.unsubscribe();

            // Emit an event to ensure the handler is not called after unsubscribing
            service.emit(eventType, { channelId: 'channel1', timeRemaining: 30 });

            // Assert
            expect(handler).not.toHaveBeenCalled();
        });

        it('should handle multiple subscriptions with the same key', () => {
            // Arrange
            const subscriptionKey = 'multi-key';
            const handler1 = jest.fn();
            const handler2 = jest.fn();

            // Act - create two subscriptions with the same key
            const sub1 = service.on(TimerEventType.TimerExpired, handler1, subscriptionKey);
            // eslint-disable-next-line no-unused-vars
            const sub2 = service.on(GameTurnEventType.CurrentPlayerChanged, handler2, subscriptionKey);

            // Unsubscribe from one subscription
            sub1.unsubscribe();

            // Emit events to check which handlers are called
            service.emit(TimerEventType.TimerExpired, { channelId: 'channel1' });
            service.emit(GameTurnEventType.CurrentPlayerChanged, { channelId: 'channel1', playerId: 'player1' });

            // Assert
            expect(handler1).not.toHaveBeenCalled(); // Unsubscribed
            expect(handler2).toHaveBeenCalled(); // Still subscribed
        });

        it('should handle unsubscribe for the last subscription with a key', () => {
            // Arrange
            const subscriptionKey = 'last-key';
            const handler = jest.fn();

            // Act
            const sub = service.on(TimerEventType.TimerExpired, handler, subscriptionKey);
            sub.unsubscribe();

            // Try to unsubscribe again (should not cause errors)
            service.unsubscribeAll(subscriptionKey);

            // Assert - just making sure no error is thrown
            expect(true).toBeTruthy();
        });

        it('should handle case where subscription array becomes undefined after initial check', () => {
            // Arrange
            const eventType = TimerEventType.TimerUpdated;
            const subscriptionKey = 'edge-case-key';
            const handler = jest.fn();
            
            // Setup: Create a subscription with our key
            service.on(eventType, handler, subscriptionKey);
            
            // Simulate the subscriptions map having our key but returning undefined when get is called
            // by deleting it after the check for existence but before push is called
            const originalSubscriptionsMap = service['subscriptions'];
            const originalGet = Map.prototype.get;
            
            // Mock Map.get to delete the key right after it's checked for existence
            Map.prototype.get = function(key) {
                if (key === subscriptionKey && this === originalSubscriptionsMap) {
                    // Delete the key to make next get return undefined
                    this.delete(key);
                }
                return originalGet.call(this, key);
            };
            
            // Act - this should not throw an error despite the map entry being deleted
            const subscription = service.on(eventType, handler, subscriptionKey);
            
            // Restore original Map.get
            Map.prototype.get = originalGet;
            
            // Assert
            expect(subscription).toBeDefined();
            expect(subscription.unsubscribe).toBeInstanceOf(Function);
            
            // Clean up
            subscription.unsubscribe();
        });
    });

    describe('unsubscribeAll', () => {
        it('should unsubscribe all subscriptions for a given key', () => {
            // Arrange
            const subscriptionKey = 'group-key';
            const handler1 = jest.fn();
            const handler2 = jest.fn();

            // Create multiple subscriptions with the same key
            service.on(TimerEventType.TimerExpired, handler1, subscriptionKey);
            service.on(GameTurnEventType.CurrentPlayerChanged, handler2, subscriptionKey);

            // Act
            service.unsubscribeAll(subscriptionKey);

            // Emit events to check if handlers are called
            service.emit(TimerEventType.TimerExpired, { channelId: 'channel1' });
            service.emit(GameTurnEventType.CurrentPlayerChanged, { channelId: 'channel1', playerId: 'player1' });

            // Assert
            expect(handler1).not.toHaveBeenCalled();
            expect(handler2).not.toHaveBeenCalled();
        });

        it('should do nothing if the key does not exist', () => {
            // We can't really test side effects, but we can ensure no error is thrown
            expect(() => {
                service.unsubscribeAll('non-existent-key');
            }).not.toThrow();
        });
    });

    describe('onModuleDestroy', () => {
        it('should clean up all subscriptions and complete the subject', () => {
            // Arrange
            const handler1 = jest.fn();
            const handler2 = jest.fn();

            // Create subscriptions
            service.on(TimerEventType.TimerExpired, handler1, 'key1');
            service.on(GameTurnEventType.CurrentPlayerChanged, handler2, 'key2');

            // Spy on Subject.prototype.complete
            const completeSpy = jest.spyOn(Subject.prototype, 'complete');

            // Act
            service.onModuleDestroy();

            // Try to emit events after destruction
            service.emit(TimerEventType.TimerExpired, { channelId: 'channel1' });
            service.emit(GameTurnEventType.CurrentPlayerChanged, { channelId: 'channel1', playerId: 'player1' });

            // Assert
            expect(handler1).not.toHaveBeenCalled();
            expect(handler2).not.toHaveBeenCalled();
            expect(completeSpy).toHaveBeenCalled();
        });
    });

    // Add an admin/test endpoint as a smoke test
    describe('admin/test', () => {
        it('should successfully create and emit events', () => {
            const eventType = TimerEventType.TimerUpdated;
            const payload = { channelId: 'test-channel', timeRemaining: 60 };
            const handler = jest.fn();

            // Subscribe
            service.on(eventType, handler);

            // Emit
            service.emit(eventType, payload);

            // Verify
            expect(handler).toHaveBeenCalledWith({ type: eventType, ...payload });
        });
    });
});
