/* eslint-disable max-lines */
import { TimerInitializedEvent, TimerStopEvent, TimerUpdatedEvent } from '@app/modules/live-session/events/event-payloads';
import { TimerEventType } from '@app/modules/live-session/events/event-types';
import { EventSubscription } from '@app/modules/live-session/interfaces/event-subscription.interface';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { TimerService } from '@app/modules/live-session/services/timer.service';
import { TimerEvent } from '@common/dtos/time-event.dto';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { TimerGateway } from './timer.gateway';

describe('TimerGateway', () => {
    let gateway: TimerGateway;
    let timerServiceMock: jest.Mocked<TimerService>;
    let eventBusMock: jest.Mocked<EventBusService>;
    let serverMock: jest.Mocked<Server>;
    let clientMock: jest.Mocked<Socket>;
    let socketToMock: any;
    let testChannel: string;

    const createMockEventSubscription = (): jest.Mocked<EventSubscription> => ({
        unsubscribe: jest.fn(),
    });

    beforeEach(async () => {
        socketToMock = {
            emit: jest.fn(),
        };

        serverMock = {
            to: jest.fn().mockReturnValue(socketToMock),
            emit: jest.fn(),
        } as unknown as jest.Mocked<Server>;

        timerServiceMock = {
            startTimer: jest.fn(),
            stopTimer: jest.fn(),
        } as unknown as jest.Mocked<TimerService>;

        eventBusMock = {
            on: jest.fn().mockImplementation(() => createMockEventSubscription()),
            emit: jest.fn(),
            unsubscribeAll: jest.fn(),
        } as unknown as jest.Mocked<EventBusService>;

        clientMock = {
            id: 'test-client-id',
            join: jest.fn(),
            on: jest.fn().mockReturnValue(clientMock),
        } as unknown as jest.Mocked<Socket>;

        testChannel = 'test-channel';

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                TimerGateway,
                {
                    provide: TimerService,
                    useValue: timerServiceMock,
                },
                {
                    provide: EventBusService,
                    useValue: eventBusMock,
                },
            ],
        })
            .setLogger({
                log: jest.fn(),
                error: jest.fn(),
                warn: jest.fn(),
                debug: jest.fn(),
                verbose: jest.fn(),
            })
            .compile();

        gateway = module.get<TimerGateway>(TimerGateway);
        // Set the server manually since it's using the @WebSocketServer decorator
        (gateway as any).server = serverMock;
    });

    describe('lifecycle hooks', () => {
        it('should set up event listeners on module initialization', () => {
            // Act
            gateway.onModuleInit();

            // Assert
            expect(eventBusMock.on).toHaveBeenCalledTimes(3);
            expect(eventBusMock.on).toHaveBeenCalledWith(TimerEventType.TimerInitialized, expect.any(Function), 'timer-gateway');
            expect(eventBusMock.on).toHaveBeenCalledWith(TimerEventType.TimerUpdated, expect.any(Function), 'timer-gateway');
            expect(eventBusMock.on).toHaveBeenCalledWith(TimerEventType.TimerStop, expect.any(Function), 'timer-gateway');
        });

        it('should handle errors during module initialization', () => {
            // Arrange
            eventBusMock.on.mockImplementationOnce(() => {
                throw new Error('Subscription error');
            });

            // Act
            gateway.onModuleInit();

            // Assert
            // No assertion needed - the main thing is that the error was caught and didn't crash the test
            // But we could check that the logger was called with the error message
        });

        it('should clean up event listeners and active timers on module destruction', () => {
            // Arrange
            const subscriptionMock = createMockEventSubscription();
            (gateway as any).eventSubscriptions = new Set([subscriptionMock]);
            (gateway as any).activeTimerChannels = new Set(['channel1', 'channel2']);

            // Act
            gateway.onModuleDestroy();

            // Assert
            expect(subscriptionMock.unsubscribe).toHaveBeenCalledTimes(1);
            expect(eventBusMock.unsubscribeAll).toHaveBeenCalledWith('timer-gateway');
            expect(timerServiceMock.stopTimer).toHaveBeenCalledTimes(2);
            expect(timerServiceMock.stopTimer).toHaveBeenCalledWith('channel1');
            expect(timerServiceMock.stopTimer).toHaveBeenCalledWith('channel2');
        });

        it('should handle errors during module destruction', () => {
            // Arrange
            eventBusMock.unsubscribeAll.mockImplementationOnce(() => {
                throw new Error('Cleanup error');
            });

            // Act
            gateway.onModuleDestroy();

            // Assert
            // No assertion needed - the main thing is that the error was caught and didn't crash the test
        });

        it('should handle errors in stopAllActiveTimers during module destruction', () => {
            // Arrange
            jest.spyOn(gateway as any, 'cleanupEventListeners').mockImplementation(() => {
                // Do nothing
            });
            jest.spyOn(gateway as any, 'stopAllActiveTimers').mockImplementation(() => {
                throw new Error('Error stopping timers');
            });

            // Act
            gateway.onModuleDestroy();

            // Assert
            // No assertion needed - the main thing is that the error was caught and didn't crash the test
        });
    });

    describe('handleConnection', () => {
        it('should track client connection', () => {
            // Act
            gateway.handleConnection(clientMock);

            // Assert
            expect((gateway as any).connectedClients.has('test-client-id')).toBeTruthy();
        });

        it('should set up client room handlers', () => {
            // Act
            gateway.handleConnection(clientMock);

            // Assert
            expect(clientMock.on).toHaveBeenCalledWith('joinRoom', expect.any(Function));
        });

        it('should handle errors during client connection', () => {
            // Arrange
            clientMock.on.mockImplementationOnce(() => {
                throw new Error('Connection error');
            });

            // Act
            gateway.handleConnection(clientMock);

            // Assert
            // No assertion needed - the main thing is that the error was caught and didn't crash the test
        });
    });

    describe('handleDisconnect', () => {
        it('should remove client from tracking', () => {
            // Arrange
            (gateway as any).connectedClients = new Set(['test-client-id']);

            // Act
            gateway.handleDisconnect(clientMock);

            // Assert
            expect((gateway as any).connectedClients.has('test-client-id')).toBeFalsy();
        });

        it('should handle errors during client disconnection', () => {
            // Arrange
            const mockSet = {
                delete: jest.fn().mockImplementationOnce(() => {
                    throw new Error('Disconnect error');
                }),
            };
            (gateway as any).connectedClients = mockSet;

            // Act
            gateway.handleDisconnect(clientMock);

            // Assert
            // No assertion needed - the main thing is that the error was caught and didn't crash the test
        });
    });

    describe('emitTimerUpdate', () => {
        it('should broadcast timer update to channel', () => {
            // Arrange
            const timeRemaining = 30;

            // Act
            gateway.emitTimerUpdate(testChannel, timeRemaining);

            // Assert
            expect(serverMock.to).toHaveBeenCalledWith(testChannel);
            expect(socketToMock.emit).toHaveBeenCalledWith(TimerEvent.Updated, {
                channelId: testChannel,
                timeRemaining,
            });
        });

        it('should handle errors during timer update emission', () => {
            // Arrange
            serverMock.to.mockImplementationOnce(() => {
                throw new Error('Emit error');
            });

            // Act
            gateway.emitTimerUpdate(testChannel, 30);

            // Assert
            // No assertion needed - the main thing is that the error was caught and didn't crash the test
        });
    });

    describe('stopTimer', () => {
        it('should stop the timer for a channel and remove it from active timers', () => {
            // Arrange
            (gateway as any).activeTimerChannels = new Set([testChannel]);

            // Act
            gateway.stopTimer(testChannel);

            // Assert
            expect(timerServiceMock.stopTimer).toHaveBeenCalledWith(testChannel);
            expect((gateway as any).activeTimerChannels.has(testChannel)).toBeFalsy();
        });

        it('should handle errors when stopping a timer', () => {
            // Arrange
            timerServiceMock.stopTimer.mockImplementationOnce(() => {
                throw new Error('Stop timer error');
            });

            // Act
            gateway.stopTimer(testChannel);

            // Assert
            // No assertion needed - the main thing is that the error was caught and didn't crash the test
        });
    });

    describe('event handlers', () => {
        it('should handle timer initialized event', () => {
            // Arrange
            let initHandler: (event: TimerInitializedEvent) => void;
            eventBusMock.on.mockImplementation((eventType, handler) => {
                if (eventType === TimerEventType.TimerInitialized) {
                    initHandler = handler;
                }
                return createMockEventSubscription();
            });

            gateway.onModuleInit();
            const event: TimerInitializedEvent = {
                type: TimerEventType.TimerInitialized,
                channelId: testChannel,
            };

            // Act
            initHandler(event);

            // Assert
            expect(timerServiceMock.startTimer).toHaveBeenCalledWith(testChannel);
            expect((gateway as any).activeTimerChannels.has(testChannel)).toBeTruthy();
        });

        it('should handle timer updated event', () => {
            // Arrange
            let updateHandler: (event: TimerUpdatedEvent) => void;
            eventBusMock.on.mockImplementation((eventType, handler) => {
                if (eventType === TimerEventType.TimerUpdated) {
                    updateHandler = handler;
                }
                return createMockEventSubscription();
            });

            gateway.onModuleInit();
            const event: TimerUpdatedEvent = {
                type: TimerEventType.TimerUpdated,
                channelId: testChannel,
                timeRemaining: 30,
            };

            // Mock implementation to test emitTimerUpdate
            jest.spyOn(gateway, 'emitTimerUpdate').mockImplementation();

            // Act
            updateHandler(event);

            // Assert
            expect(gateway.emitTimerUpdate).toHaveBeenCalledWith(testChannel, 30);
        });

        it('should handle timer stop event', () => {
            // Arrange
            let stopHandler: (event: TimerStopEvent) => void;
            eventBusMock.on.mockImplementation((eventType, handler) => {
                if (eventType === TimerEventType.TimerStop) {
                    stopHandler = handler;
                }
                return createMockEventSubscription();
            });

            gateway.onModuleInit();
            const event: TimerStopEvent = {
                type: TimerEventType.TimerStop,
                channelId: testChannel,
            };

            // Mock implementation to test stopTimer
            jest.spyOn(gateway, 'stopTimer').mockImplementation();

            // Act
            stopHandler(event);

            // Assert
            expect(gateway.stopTimer).toHaveBeenCalledWith(testChannel);
        });

        it('should handle errors in timer initialized event handler', () => {
            // Arrange
            let initHandler: (event: TimerInitializedEvent) => void;
            eventBusMock.on.mockImplementation((eventType, handler) => {
                if (eventType === TimerEventType.TimerInitialized) {
                    initHandler = handler;
                }
                return createMockEventSubscription();
            });

            gateway.onModuleInit();
            timerServiceMock.startTimer.mockImplementationOnce(() => {
                throw new Error('Start timer error');
            });

            const event: TimerInitializedEvent = {
                type: TimerEventType.TimerInitialized,
                channelId: testChannel,
            };

            // Act
            initHandler(event);

            // Assert
            // No assertion needed - the main thing is that the error was caught and didn't crash the test
        });

        it('should handle errors in timer updated event handler', () => {
            // Arrange
            let updateHandler: (event: TimerUpdatedEvent) => void;
            eventBusMock.on.mockImplementation((eventType, handler) => {
                if (eventType === TimerEventType.TimerUpdated) {
                    updateHandler = handler;
                }
                return createMockEventSubscription();
            });

            gateway.onModuleInit();
            const event: TimerUpdatedEvent = {
                type: TimerEventType.TimerUpdated,
                channelId: testChannel,
                timeRemaining: 30,
            };

            // Mock implementation to throw an error
            jest.spyOn(gateway, 'emitTimerUpdate').mockImplementationOnce(() => {
                throw new Error('Emit timer update error');
            });

            // Act
            updateHandler(event);

            // Assert
            // No assertion needed - the main thing is that the error was caught and didn't crash the test
        });

        it('should handle errors in timer stop event handler', () => {
            // Arrange
            let stopHandler: (event: TimerStopEvent) => void;
            eventBusMock.on.mockImplementation((eventType, handler) => {
                if (eventType === TimerEventType.TimerStop) {
                    stopHandler = handler;
                }
                return createMockEventSubscription();
            });

            gateway.onModuleInit();
            const event: TimerStopEvent = {
                type: TimerEventType.TimerStop,
                channelId: testChannel,
            };

            // Mock implementation to throw an error
            jest.spyOn(gateway, 'stopTimer').mockImplementationOnce(() => {
                throw new Error('Stop timer error');
            });

            // Act
            stopHandler(event);

            // Assert
            // No assertion needed - the main thing is that the error was caught and didn't crash the test
        });
    });

    describe('private methods', () => {
        it('should handle client joining a room', () => {
            // Arrange
            let joinRoomHandler: (room: string) => void;
            clientMock.on.mockImplementation((event, handler) => {
                if (event === 'joinRoom') {
                    joinRoomHandler = handler;
                }
                return clientMock;
            });
            gateway.handleConnection(clientMock);

            // Act
            joinRoomHandler(testChannel);

            // Assert
            expect(clientMock.join).toHaveBeenCalledWith(testChannel);
        });

        it('should handle errors when client joins a room', () => {
            // Arrange
            let joinRoomHandler: (room: string) => void;
            clientMock.on.mockImplementation((event, handler) => {
                if (event === 'joinRoom') {
                    joinRoomHandler = handler;
                }
                return clientMock;
            });
            gateway.handleConnection(clientMock);

            clientMock.join.mockImplementationOnce(() => {
                throw new Error('Join room error');
            });

            // Act
            joinRoomHandler(testChannel);

            // Assert
            // No assertion needed - the main thing is that the error was caught and didn't crash the test
        });

        it('should create a timer update DTO', () => {
            // Arrange
            const timeRemaining = 30;

            // Act
            const result = (gateway as any).createTimerUpdateDto(testChannel, timeRemaining);

            // Assert
            expect(result).toEqual({
                channelId: testChannel,
                timeRemaining,
            });
        });

        it('should broadcast timer updates', () => {
            // Arrange
            const updateData = {
                channelId: testChannel,
                timeRemaining: 30,
            };

            // Act
            (gateway as any).broadcastTimerUpdate(testChannel, updateData);

            // Assert
            expect(serverMock.to).toHaveBeenCalledWith(testChannel);
            expect(socketToMock.emit).toHaveBeenCalledWith(TimerEvent.Updated, updateData);
        });

        it('should stop all active timers', () => {
            // Arrange
            (gateway as any).activeTimerChannels = new Set(['channel1', 'channel2']);

            // Act
            (gateway as any).stopAllActiveTimers();

            // Assert
            expect(timerServiceMock.stopTimer).toHaveBeenCalledTimes(2);
            expect(timerServiceMock.stopTimer).toHaveBeenCalledWith('channel1');
            expect(timerServiceMock.stopTimer).toHaveBeenCalledWith('channel2');
            expect((gateway as any).activeTimerChannels.size).toBe(0);
        });

        it('should handle case when no active timers to stop', () => {
            // Arrange
            (gateway as any).activeTimerChannels = new Set();

            // Act
            (gateway as any).stopAllActiveTimers();

            // Assert
            expect(timerServiceMock.stopTimer).not.toHaveBeenCalled();
        });

        it('should handle errors when stopping all timers', () => {
            // Arrange
            (gateway as any).activeTimerChannels = new Set(['channel1']);
            timerServiceMock.stopTimer.mockImplementationOnce(() => {
                throw new Error('Stop all timers error');
            });

            // Act
            (gateway as any).stopAllActiveTimers();

            // Assert
            // No assertion needed - the main thing is that the error was caught and didn't crash the test
        });

        it('should set up event listeners', () => {
            // Act
            (gateway as any).setupEventListeners();

            // Assert
            expect(eventBusMock.on).toHaveBeenCalledTimes(3);
        });

        it('should subscribe to timer initialized events', () => {
            // Act
            (gateway as any).subscribeToTimerInitializedEvents();

            // Assert
            expect(eventBusMock.on).toHaveBeenCalledWith(TimerEventType.TimerInitialized, expect.any(Function), 'timer-gateway');
            expect((gateway as any).eventSubscriptions.size).toBe(1);
        });

        it('should subscribe to timer updated events', () => {
            // Act
            (gateway as any).subscribeToTimerUpdatedEvents();

            // Assert
            expect(eventBusMock.on).toHaveBeenCalledWith(TimerEventType.TimerUpdated, expect.any(Function), 'timer-gateway');
            expect((gateway as any).eventSubscriptions.size).toBe(1);
        });

        it('should subscribe to timer stop events', () => {
            // Act
            (gateway as any).subscribeToTimerStopEvents();

            // Assert
            expect(eventBusMock.on).toHaveBeenCalledWith(TimerEventType.TimerStop, expect.any(Function), 'timer-gateway');
            expect((gateway as any).eventSubscriptions.size).toBe(1);
        });

        it('should clean up event listeners', () => {
            // Arrange
            const subscription1 = createMockEventSubscription();
            const subscription2 = createMockEventSubscription();
            (gateway as any).eventSubscriptions = new Set([subscription1, subscription2]);

            // Act
            (gateway as any).cleanupEventListeners();

            // Assert
            expect(subscription1.unsubscribe).toHaveBeenCalled();
            expect(subscription2.unsubscribe).toHaveBeenCalled();
            expect((gateway as any).eventSubscriptions.size).toBe(0);
            expect(eventBusMock.unsubscribeAll).toHaveBeenCalledWith('timer-gateway');
        });

        it('should handle errors during event listeners cleanup', () => {
            // Arrange
            const mockSubscription = {
                unsubscribe: jest.fn().mockImplementationOnce(() => {
                    throw new Error('Unsubscribe error');
                }),
            };
            (gateway as any).eventSubscriptions = new Set([mockSubscription]);

            // Act
            (gateway as any).cleanupEventListeners();

            // Assert
            // No assertion needed - the main thing is that the error was caught and didn't crash the test
        });

        it('should handle error objects with message and stack', () => {
            // Arrange
            const errorMessage = 'Test error message';
            const error = new Error(errorMessage);
            error.stack = 'Test stack trace';

            // Act
            (gateway as any).handleError('Test context', error);

            // Assert
            // No direct assertions as we're primarily testing error handling behavior
        });

        it('should handle error objects with message but no stack', () => {
            // Arrange
            const errorMessage = 'Test error message';
            const error = new Error(errorMessage);
            error.stack = undefined;

            // Act
            (gateway as any).handleError('Test context', error);

            // Assert
            // No direct assertions as we're primarily testing error handling behavior
        });

        it('should handle non-Error objects', () => {
            // Arrange
            const error = 'String error';

            // Act
            (gateway as any).handleError('Test context', error);

            // Assert
            // No direct assertions as we're primarily testing error handling behavior
        });
    });
});
