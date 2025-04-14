/* eslint-disable @typescript-eslint/ban-types */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';

import {
    TimerInitializedEvent,
    TimerPausedEvent,
    TimerResumedEvent,
    TimerStopEvent,
    TimerUpdatedEvent,
} from '@app/modules/live-session/events/event-payloads';
import { TimerEventType } from '@app/modules/live-session/events/event-types';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { TimerService } from '@app/modules/live-session/services/timer/timer.service';
import { TimerEvent } from '@common/dtos/time-event.dto';

import { TimerGateway } from './timer.gateway';

describe('TimerGateway', () => {
    let gateway: TimerGateway;
    // eslint-disable-next-line no-unused-vars
    let timerService: TimerService;
    // eslint-disable-next-line no-unused-vars
    let eventBus: EventBusService;
    let mockServer: Server;

    // Mock data
    const mockChannelId = 'channel123';
    const mockTimeRemaining = 60;
    const mockClientId = 'client123';

    // Helper to get private properties
    const getPrivateProperty = <T>(instance: any, propertyName: string): T => {
        return instance[propertyName] as T;
    };

    const mockSocket = {
        id: mockClientId,
        join: jest.fn(),
        // eslint-disable-next-line no-unused-vars
        on: jest.fn((event, handler) => {
            return mockSocket;
        }),
    } as any as Socket;

    const mockEventBus = {
        on: jest.fn(),
        emit: jest.fn(),
        unsubscribe: jest.fn(),
        unsubscribeAll: jest.fn(),
    };

    const mockTimerService = {
        startTimer: jest.fn(),
        stopTimer: jest.fn(),
        pauseTimer: jest.fn(),
        resumeTimer: jest.fn(),
    };

    beforeEach(async () => {
        jest.clearAllMocks();

        mockServer = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
        } as any as Server;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                TimerGateway,
                {
                    provide: TimerService,
                    useValue: mockTimerService,
                },
                {
                    provide: EventBusService,
                    useValue: mockEventBus,
                },
            ],
        }).compile();

        gateway = module.get<TimerGateway>(TimerGateway);
        timerService = module.get<TimerService>(TimerService);
        eventBus = module.get<EventBusService>(EventBusService);

        // Set the WebSocketServer
        (gateway as any).server = mockServer;
    });

    describe('lifecycle methods', () => {
        it('should setup event listeners on module init', () => {
            // Act
            gateway.onModuleInit();

            // Assert
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(mockEventBus.on).toHaveBeenCalledTimes(5);
            expect(mockEventBus.on).toHaveBeenCalledWith(TimerEventType.TimerInitialized, expect.any(Function), 'timer-gateway');
            expect(mockEventBus.on).toHaveBeenCalledWith(TimerEventType.TimerUpdated, expect.any(Function), 'timer-gateway');
            expect(mockEventBus.on).toHaveBeenCalledWith(TimerEventType.TimerStop, expect.any(Function), 'timer-gateway');
            expect(mockEventBus.on).toHaveBeenCalledWith(TimerEventType.TimerPaused, expect.any(Function), 'timer-gateway');
            expect(mockEventBus.on).toHaveBeenCalledWith(TimerEventType.TimerResumed, expect.any(Function), 'timer-gateway');
        });

        it('should call setupEventListeners from onModuleInit', () => {
            // Arrange
            const setupEventListenersSpy = jest.spyOn(gateway as any, 'setupEventListeners');

            // Act
            gateway.onModuleInit();

            // Assert
            expect(setupEventListenersSpy).toHaveBeenCalledTimes(1);
        });

        it('should call subscribeToTimerEvents from setupEventListeners', () => {
            // Arrange
            const subscribeToTimerEventsSpy = jest.spyOn(gateway as any, 'subscribeToTimerEvents');

            const setupEventListeners = getPrivateProperty<Function>(gateway, 'setupEventListeners').bind(gateway);

            // Act
            setupEventListeners();

            // Assert
            expect(subscribeToTimerEventsSpy).toHaveBeenCalledTimes(1);
        });

        it('should cleanup event listeners using cleanupEventListeners method', () => {
            // Arrange
            const cleanupEventListeners = getPrivateProperty<Function>(gateway, 'cleanupEventListeners').bind(gateway);

            // Act
            cleanupEventListeners();

            // Assert
            expect(mockEventBus.unsubscribeAll).toHaveBeenCalledWith('timer-gateway');
        });

        it('should cleanup event listeners and stop timers on module destroy', () => {
            // Arrange
            const activeTimerChannels = getPrivateProperty<Set<string>>(gateway, 'activeTimerChannels');
            activeTimerChannels.add(mockChannelId);

            // Act
            gateway.onModuleDestroy();

            // Assert
            expect(mockEventBus.unsubscribeAll).toHaveBeenCalledWith('timer-gateway');
            expect(mockTimerService.stopTimer).toHaveBeenCalledWith(mockChannelId);
            expect(activeTimerChannels.size).toBe(0);
        });
    });

    describe('gateway connection methods', () => {
        it('should add client to connected clients on connection', () => {
            // Act
            gateway.handleConnection(mockSocket);

            // Assert
            const connectedClients = getPrivateProperty<Set<string>>(gateway, 'connectedClients');
            expect(connectedClients.has(mockClientId)).toBe(true);
            expect(mockSocket.on).toHaveBeenCalledWith('joinRoom', expect.any(Function));
        });

        it('should remove client from connected clients on disconnection', () => {
            // Arrange
            const connectedClients = getPrivateProperty<Set<string>>(gateway, 'connectedClients');
            connectedClients.add(mockClientId);

            // Act
            gateway.handleDisconnect(mockSocket);

            // Assert
            expect(connectedClients.has(mockClientId)).toBe(false);
        });

        it('should handle client joining a room', () => {
            // Arrange
            let joinRoomHandler: (room: string) => void;

            // Mock on method to capture the handler
            jest.spyOn(mockSocket, 'on').mockImplementation((event: string, handler: any) => {
                if (event === 'joinRoom') {
                    joinRoomHandler = handler;
                }
                return mockSocket;
            });

            // Act
            gateway.handleConnection(mockSocket);

            // Call the handler directly
            // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
            joinRoomHandler!(mockChannelId);

            // Assert
            expect(mockSocket.join).toHaveBeenCalledWith(mockChannelId);
        });

        it('should set up client room handlers directly', () => {
            // Arrange
            const setupClientRoomHandlers = getPrivateProperty<Function>(gateway, 'setupClientRoomHandlers').bind(gateway);

            // Act
            setupClientRoomHandlers(mockSocket);

            // Assert
            expect(mockSocket.on).toHaveBeenCalledWith('joinRoom', expect.any(Function));
        });
    });

    describe('public methods', () => {
        it('should emit timer update to channel', () => {
            // Act
            gateway.emitTimerUpdate(mockChannelId, mockTimeRemaining);

            // Assert
            expect(mockServer.to).toHaveBeenCalledWith(mockChannelId);
            expect(mockServer.emit).toHaveBeenCalledWith(TimerEvent.Updated, { channelId: mockChannelId, timeRemaining: mockTimeRemaining });
        });

        it('should stop timer for channel', () => {
            // Arrange
            const activeTimerChannels = getPrivateProperty<Set<string>>(gateway, 'activeTimerChannels');
            activeTimerChannels.add(mockChannelId);

            // Act
            gateway.stopTimer(mockChannelId);

            // Assert
            expect(mockTimerService.stopTimer).toHaveBeenCalledWith(mockChannelId);
            expect(activeTimerChannels.has(mockChannelId)).toBe(false);
        });
    });

    describe('event handlers', () => {
        it('should handle timer initialized event', () => {
            // Arrange
            gateway.onModuleInit();
            const initEvent: TimerInitializedEvent = {
                channelId: mockChannelId,
                type: TimerEventType.TimerInitialized,
            };
            const initHandler = mockEventBus.on.mock.calls.find((call) => call[0] === TimerEventType.TimerInitialized)[1];

            // Act
            initHandler(initEvent);

            // Assert
            expect(mockTimerService.startTimer).toHaveBeenCalledWith(mockChannelId);
            const activeTimerChannels = getPrivateProperty<Set<string>>(gateway, 'activeTimerChannels');
            expect(activeTimerChannels.has(mockChannelId)).toBe(true);
        });

        it('should handle timer updated event', () => {
            // Arrange
            gateway.onModuleInit();
            const updateEvent: TimerUpdatedEvent = {
                channelId: mockChannelId,
                timeRemaining: mockTimeRemaining,
                type: TimerEventType.TimerUpdated,
            };
            const updateHandler = mockEventBus.on.mock.calls.find((call) => call[0] === TimerEventType.TimerUpdated)[1];

            const spyEmitUpdate = jest.spyOn(gateway, 'emitTimerUpdate');

            // Act
            updateHandler(updateEvent);

            // Assert
            expect(spyEmitUpdate).toHaveBeenCalledWith(mockChannelId, mockTimeRemaining);
        });

        it('should handle timer stop event', () => {
            // Arrange
            gateway.onModuleInit();
            const stopEvent: TimerStopEvent = {
                channelId: mockChannelId,
                type: TimerEventType.TimerStop,
            };
            const stopHandler = mockEventBus.on.mock.calls.find((call) => call[0] === TimerEventType.TimerStop)[1];

            const spyStopTimer = jest.spyOn(gateway, 'stopTimer');

            // Act
            stopHandler(stopEvent);

            // Assert
            expect(spyStopTimer).toHaveBeenCalledWith(mockChannelId);
        });

        it('should handle timer paused event', () => {
            // Arrange
            gateway.onModuleInit();
            const pauseEvent: TimerPausedEvent = {
                channelId: mockChannelId,
                timeRemaining: mockTimeRemaining,
                type: TimerEventType.TimerPaused,
            };
            const pauseHandler = mockEventBus.on.mock.calls.find((call) => call[0] === TimerEventType.TimerPaused)[1];

            // Act
            pauseHandler(pauseEvent);

            // Assert
            expect(mockTimerService.pauseTimer).toHaveBeenCalledWith(mockChannelId);
            expect(mockServer.to).toHaveBeenCalledWith(mockChannelId);
            expect(mockServer.emit).toHaveBeenCalledWith(TimerEvent.Paused, { channelId: mockChannelId, timeRemaining: mockTimeRemaining });
        });

        it('should handle timer resumed event', () => {
            // Arrange
            gateway.onModuleInit();
            const resumeEvent: TimerResumedEvent = {
                channelId: mockChannelId,
                timeRemaining: mockTimeRemaining,
                type: TimerEventType.TimerResumed,
            };
            const resumeHandler = mockEventBus.on.mock.calls.find((call) => call[0] === TimerEventType.TimerResumed)[1];

            // Act
            resumeHandler(resumeEvent);

            // Assert
            expect(mockTimerService.resumeTimer).toHaveBeenCalledWith(mockChannelId);
            expect(mockServer.to).toHaveBeenCalledWith(mockChannelId);
            expect(mockServer.emit).toHaveBeenCalledWith(TimerEvent.Resumed, { channelId: mockChannelId, timeRemaining: mockTimeRemaining });
        });

        it('should handle timer stop event directly', () => {
            // Arrange
            const handleTimerStopEvent = getPrivateProperty<Function>(gateway, 'handleTimerStopEvent').bind(gateway);

            const stopEvent: TimerStopEvent = {
                channelId: mockChannelId,
                type: TimerEventType.TimerStop,
            };

            const spyStopTimer = jest.spyOn(gateway, 'stopTimer');

            // Act
            handleTimerStopEvent(stopEvent);

            // Assert
            expect(spyStopTimer).toHaveBeenCalledWith(mockChannelId);
        });

        it('should handle timer updated event directly', () => {
            // Arrange
            const handleTimerUpdatedEvent = getPrivateProperty<Function>(gateway, 'handleTimerUpdatedEvent').bind(gateway);

            const updateEvent: TimerUpdatedEvent = {
                channelId: mockChannelId,
                timeRemaining: mockTimeRemaining,
                type: TimerEventType.TimerUpdated,
            };

            const spyEmitUpdate = jest.spyOn(gateway, 'emitTimerUpdate');

            // Act
            handleTimerUpdatedEvent(updateEvent);

            // Assert
            expect(spyEmitUpdate).toHaveBeenCalledWith(mockChannelId, mockTimeRemaining);
        });

        it('should handle timer initialized event directly', () => {
            // Arrange
            const handleTimerInitializedEvent = getPrivateProperty<Function>(gateway, 'handleTimerInitializedEvent').bind(gateway);

            const initEvent: TimerInitializedEvent = {
                channelId: mockChannelId,
                type: TimerEventType.TimerInitialized,
            };

            // Act
            handleTimerInitializedEvent(initEvent);

            // Assert
            expect(mockTimerService.startTimer).toHaveBeenCalledWith(mockChannelId);
            const activeTimerChannels = getPrivateProperty<Set<string>>(gateway, 'activeTimerChannels');
            expect(activeTimerChannels.has(mockChannelId)).toBe(true);
        });

        it('should handle timer paused event directly', () => {
            // Arrange
            const handleTimerPausedEvent = getPrivateProperty<Function>(gateway, 'handleTimerPausedEvent').bind(gateway);

            const pauseEvent: TimerPausedEvent = {
                channelId: mockChannelId,
                timeRemaining: mockTimeRemaining,
                type: TimerEventType.TimerPaused,
            };

            // Act
            handleTimerPausedEvent(pauseEvent);

            // Assert
            expect(mockTimerService.pauseTimer).toHaveBeenCalledWith(mockChannelId);
            expect(mockServer.to).toHaveBeenCalledWith(mockChannelId);
            expect(mockServer.emit).toHaveBeenCalledWith(TimerEvent.Paused, {
                channelId: mockChannelId,
                timeRemaining: mockTimeRemaining,
            });
        });

        it('should handle timer resumed event directly', () => {
            // Arrange
            const handleTimerResumedEvent = getPrivateProperty<Function>(gateway, 'handleTimerResumedEvent').bind(gateway);

            const resumeEvent: TimerResumedEvent = {
                channelId: mockChannelId,
                timeRemaining: mockTimeRemaining,
                type: TimerEventType.TimerResumed,
            };

            // Act
            handleTimerResumedEvent(resumeEvent);

            // Assert
            expect(mockTimerService.resumeTimer).toHaveBeenCalledWith(mockChannelId);
            expect(mockServer.to).toHaveBeenCalledWith(mockChannelId);
            expect(mockServer.emit).toHaveBeenCalledWith(TimerEvent.Resumed, {
                channelId: mockChannelId,
                timeRemaining: mockTimeRemaining,
            });
        });
    });

    describe('private methods', () => {
        it('should create timer update DTO correctly', () => {
            // Act
            const createTimerUpdateDto = getPrivateProperty<Function>(gateway, 'createTimerUpdateDto').bind(gateway);

            const result = createTimerUpdateDto(mockChannelId, mockTimeRemaining);

            // Assert
            expect(result).toEqual({
                channelId: mockChannelId,
                timeRemaining: mockTimeRemaining,
            });
        });

        it('should broadcast timer update correctly', () => {
            // Arrange
            const broadcastTimerUpdate = getPrivateProperty<Function>(gateway, 'broadcastTimerUpdate').bind(gateway);

            const updateData = {
                channelId: mockChannelId,
                timeRemaining: mockTimeRemaining,
            };

            // Act
            broadcastTimerUpdate(mockChannelId, updateData);

            // Assert
            expect(mockServer.to).toHaveBeenCalledWith(mockChannelId);
            expect(mockServer.emit).toHaveBeenCalledWith(TimerEvent.Updated, updateData);
        });

        it('should stop all active timers', () => {
            // Arrange
            const activeTimerChannels = getPrivateProperty<Set<string>>(gateway, 'activeTimerChannels');
            activeTimerChannels.add('channel1');
            activeTimerChannels.add('channel2');

            // eslint-disable-next-line @typescript-eslint/ban-types
            const stopAllActiveTimers = getPrivateProperty<Function>(gateway, 'stopAllActiveTimers').bind(gateway);

            // Act
            stopAllActiveTimers();

            // Assert
            expect(mockTimerService.stopTimer).toHaveBeenCalledTimes(2);
            expect(mockTimerService.stopTimer).toHaveBeenCalledWith('channel1');
            expect(mockTimerService.stopTimer).toHaveBeenCalledWith('channel2');
            expect(activeTimerChannels.size).toBe(0);
        });
    });

    describe('event listeners', () => {
        it('should subscribe to all timer events', () => {
            // Arrange
            const subscribeToTimerEvents = getPrivateProperty<Function>(gateway, 'subscribeToTimerEvents').bind(gateway);

            // Act
            subscribeToTimerEvents();

            // Assert
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(mockEventBus.on).toHaveBeenCalledTimes(5);
            expect(mockEventBus.on).toHaveBeenCalledWith(TimerEventType.TimerInitialized, expect.any(Function), 'timer-gateway');
            expect(mockEventBus.on).toHaveBeenCalledWith(TimerEventType.TimerUpdated, expect.any(Function), 'timer-gateway');
            expect(mockEventBus.on).toHaveBeenCalledWith(TimerEventType.TimerStop, expect.any(Function), 'timer-gateway');
            expect(mockEventBus.on).toHaveBeenCalledWith(TimerEventType.TimerPaused, expect.any(Function), 'timer-gateway');
            expect(mockEventBus.on).toHaveBeenCalledWith(TimerEventType.TimerResumed, expect.any(Function), 'timer-gateway');
        });
    });
});
