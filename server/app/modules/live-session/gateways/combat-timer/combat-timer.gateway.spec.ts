import { Test, TestingModule } from '@nestjs/testing';
import { Server } from 'socket.io';

import { CombatTimerUpdateEvent } from '@app/modules/live-session/events/event-payloads';
import { TimerEventType } from '@app/modules/live-session/events/event-types';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { CombatSocketEvent } from '@common/dtos/combat-event.dto';
import { CombatTimerGateway } from './combat-timer.gateway';

describe('CombatTimerGateway', () => {
    let gateway: CombatTimerGateway;
    let eventBus: EventBusService;
    let server: Server;

    // Mock data
    const mockChannelId = 'channel123';
    const mockSubscription = { unsubscribe: jest.fn() };

    beforeEach(async () => {
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                CombatTimerGateway,
                {
                    provide: EventBusService,
                    useValue: {
                        on: jest.fn().mockReturnValue(mockSubscription),
                        unsubscribeAll: jest.fn(),
                    },
                },
            ],
        }).compile();

        gateway = module.get<CombatTimerGateway>(CombatTimerGateway);
        eventBus = module.get<EventBusService>(EventBusService);

        // Mock server
        server = {
            to: jest.fn().mockReturnValue({
                emit: jest.fn(),
            }),
        } as unknown as Server;

        // Set the private server property using reflection
        Object.defineProperty(gateway, 'server', { value: server });
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    describe('initialization', () => {
        it('should subscribe to timer update event on init', () => {
            // Act
            gateway.onModuleInit();

            // Assert
            expect(eventBus.on).toHaveBeenCalledTimes(1);
            expect(eventBus.on).toHaveBeenCalledWith(TimerEventType.CombatTimerUpdate, expect.any(Function), 'combat-timer-gateway');
        });

        it('should clean up event listeners on destroy', () => {
            // Arrange
            const mockEventSub = { unsubscribe: jest.fn() };
            jest.spyOn(eventBus, 'on').mockReturnValueOnce(mockEventSub);

            // Subscribe to events
            gateway.onModuleInit();

            // Act
            gateway.onModuleDestroy();

            // Assert
            expect(mockEventSub.unsubscribe).toHaveBeenCalled();
            expect(eventBus.unsubscribeAll).toHaveBeenCalledWith('combat-timer-gateway');
        });
    });

    describe('event handlers', () => {
        describe('handleCombatTimerUpdateEvent', () => {
            it('should emit timer update event', () => {
                // Arrange
                const mockEvent: CombatTimerUpdateEvent = {
                    channelId: mockChannelId,
                    turnTimeRemaining: 10000, // 10 seconds
                    type: TimerEventType.CombatTimerUpdate,
                };

                // Create a spy to get the event handler function
                const onSpy = jest.spyOn(eventBus, 'on');

                // Initialize gateway to register event handlers
                gateway.onModuleInit();

                // Get the timer update handler (first call to eventBus.on)
                const timerUpdateHandler = onSpy.mock.calls[0][1];

                // Act
                timerUpdateHandler(mockEvent);

                // Assert
                expect(server.to).toHaveBeenCalledWith(mockChannelId);
                expect(server.to(mockChannelId).emit).toHaveBeenCalledWith(CombatSocketEvent.TimerUpdate, {
                    channelId: mockChannelId,
                    turnTimeRemaining: 10000,
                });
            });
        });
    });

    describe('cleanupEventListeners', () => {
        it('should unsubscribe from all event subscriptions', () => {
            // Arrange
            const mockSub1 = { unsubscribe: jest.fn() };
            const mockSub2 = { unsubscribe: jest.fn() };

            // Use reflection to set private property
            Object.defineProperty(gateway, 'eventSubscriptions', {
                value: new Set([mockSub1, mockSub2]),
            });

            // Act
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (gateway as any).cleanupEventListeners();

            // Assert
            expect(mockSub1.unsubscribe).toHaveBeenCalled();
            expect(mockSub2.unsubscribe).toHaveBeenCalled();
            expect(eventBus.unsubscribeAll).toHaveBeenCalledWith('combat-timer-gateway');
        });
    });
});
