import { TimerInitializedEvent, TimerStopEvent, TimerUpdatedEvent } from '@app/modules/live-session/events/event-payloads';
import { TimerEventType } from '@app/modules/live-session/events/event-types';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { TimerService } from '@app/modules/live-session/services/timer.service';
import { TimerEvent } from '@common/dto/time-event.dto';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { TimerGateway } from './timer.gateway';

describe('TimerGateway', () => {
    let gateway: TimerGateway;
    let timerService: jest.Mocked<TimerService>;
    let eventBus: jest.Mocked<EventBusService>;
    let server: jest.Mocked<Server>;
    let mockClient: Partial<Socket>;
    let logger: { log: jest.Mock; debug: jest.Mock; error: jest.Mock };

    beforeEach(async () => {
        logger = {
            log: jest.fn(),
            debug: jest.fn(),
            error: jest.fn(),
        };

        jest.spyOn(Logger.prototype, 'log').mockImplementation(logger.log);
        jest.spyOn(Logger.prototype, 'debug').mockImplementation(logger.debug);
        jest.spyOn(Logger.prototype, 'error').mockImplementation(logger.error);

        // Mock TimerService
        timerService = {
            startTimer: jest.fn(),
            stopTimer: jest.fn(),
        } as unknown as jest.Mocked<TimerService>;

        // Mock EventBusService
        eventBus = {
            on: jest.fn().mockReturnValue({ unsubscribe: jest.fn() }),
            unsubscribeAll: jest.fn(),
            emit: jest.fn(),
        } as unknown as jest.Mocked<EventBusService>;

        // Mock Socket.io Server
        server = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
        } as unknown as jest.Mocked<Server>;

        // Mock Socket
        mockClient = {
            id: 'test-client-id',
            join: jest.fn(),
            on: jest.fn().mockImplementation((event, callback) => {
                if (event === 'joinRoom') {
                    // Store the callback to call it in tests
                    (mockClient as any).joinRoomCallback = callback;
                }
                return mockClient;
            }),
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                TimerGateway,
                {
                    provide: TimerService,
                    useValue: timerService,
                },
                {
                    provide: EventBusService,
                    useValue: eventBus,
                },
            ],
        }).compile();

        gateway = module.get<TimerGateway>(TimerGateway);

        // Inject the server
        (gateway as any).server = server;
    });

    it('should be defined', () => {
        expect(gateway).toBeDefined();
    });

    describe('lifecycle methods', () => {
        it('should set up event listeners on module init', () => {
            gateway.onModuleInit();

            expect(eventBus.on).toHaveBeenCalledWith(TimerEventType.TimerInitialized, expect.any(Function), 'timer-gateway');
            expect(eventBus.on).toHaveBeenCalledWith(TimerEventType.TimerUpdated, expect.any(Function), 'timer-gateway');
            expect(eventBus.on).toHaveBeenCalledWith(TimerEventType.TimerStop, expect.any(Function), 'timer-gateway');
            expect(logger.log).toHaveBeenCalledWith('Timer gateway event listeners set up');
        });

        it('should handle errors during module initialization', () => {
            eventBus.on.mockImplementationOnce(() => {
                throw new Error('Test error');
            });

            gateway.onModuleInit();
            expect(logger.error).toHaveBeenCalledWith(expect.stringContaining('Failed to initialize timer event listeners'));
        });

        it('should clean up event listeners and stop timers on module destroy', () => {
            // Setup active timer channels
            (gateway as any).activeTimerChannels = new Set(['channel-1', 'channel-2']);

            gateway.onModuleDestroy();

            expect(eventBus.unsubscribeAll).toHaveBeenCalledWith('timer-gateway');
            expect(timerService.stopTimer).toHaveBeenCalledTimes(2);
            expect(timerService.stopTimer).toHaveBeenCalledWith('channel-1');
            expect(timerService.stopTimer).toHaveBeenCalledWith('channel-2');
            expect(logger.log).toHaveBeenCalledWith('Timer gateway cleaned up');
        });

        it('should handle errors during module cleanup', () => {
            eventBus.unsubscribeAll.mockImplementationOnce(() => {
                throw new Error('Test error');
            });

            gateway.onModuleDestroy();
            expect(logger.error).toHaveBeenCalledWith(expect.stringContaining('Error cleaning up event listeners'));
        });
    });

    describe('client connection management', () => {
        it('should handle client connection', () => {
            gateway.handleConnection(mockClient as Socket);

            expect(logger.log).toHaveBeenCalledWith(expect.stringContaining('Client connected to timer gateway'));
            expect(mockClient.on).toHaveBeenCalledWith('joinRoom', expect.any(Function));
        });

        it('should handle client disconnection', () => {
            // First connect, then disconnect
            gateway.handleConnection(mockClient as Socket);
            gateway.handleDisconnect(mockClient as Socket);

            expect(logger.log).toHaveBeenCalledWith(expect.stringContaining('Client disconnected from timer gateway'));
        });

        it('should handle client joining a room', () => {
            gateway.handleConnection(mockClient as Socket);

            // Call the stored callback directly to simulate joinRoom event
            const roomId = 'test-room';
            (mockClient as any).joinRoomCallback(roomId);

            expect(mockClient.join).toHaveBeenCalledWith(roomId);
            expect(logger.log).toHaveBeenCalledWith(expect.stringContaining(`joining timer room: ${roomId}`));
        });
    });

    describe('timer event handling', () => {
        it('should handle timer initialized events', () => {
            const mockEvent: TimerInitializedEvent = {
                type: TimerEventType.TimerInitialized,
                channelId: 'test-channel',
            };

            // Manually invoke the private method
            (gateway as any).handleTimerInitializedEvent(mockEvent);

            expect(timerService.startTimer).toHaveBeenCalledWith('test-channel');
            expect(logger.log).toHaveBeenCalledWith(expect.stringContaining('Initializing timer for channel'));
        });

        it('should handle timer updated events', () => {
            const mockEvent: TimerUpdatedEvent = {
                type: TimerEventType.TimerUpdated,
                channelId: 'test-channel',
                timeRemaining: 5000,
            };

            // Manually invoke the private method
            (gateway as any).handleTimerUpdatedEvent(mockEvent);

            expect(server.to).toHaveBeenCalledWith('test-channel');
            expect(server.emit).toHaveBeenCalledWith(TimerEvent.Updated, {
                channelId: 'test-channel',
                timeRemaining: 5000,
            });
        });

        it('should handle timer stop events', () => {
            const mockEvent: TimerStopEvent = {
                type: TimerEventType.TimerStop,
                channelId: 'test-channel',
            };

            // Add channel to active timers
            (gateway as any).activeTimerChannels.add('test-channel');

            // Manually invoke the private method
            (gateway as any).handleTimerStopEvent(mockEvent);

            expect(timerService.stopTimer).toHaveBeenCalledWith('test-channel');
            expect(logger.log).toHaveBeenCalledWith(expect.stringContaining('Received timer stop event for channel'));
        });
    });

    describe('public methods', () => {
        it('should emit timer updates correctly', () => {
            gateway.emitTimerUpdate('test-channel', 3000);

            expect(server.to).toHaveBeenCalledWith('test-channel');
            expect(server.emit).toHaveBeenCalledWith(TimerEvent.Updated, {
                channelId: 'test-channel',
                timeRemaining: 3000,
            });
        });

        it('should stop timer correctly', () => {
            // Add channel to active timers
            (gateway as any).activeTimerChannels.add('test-channel');

            gateway.stopTimer('test-channel');

            expect(timerService.stopTimer).toHaveBeenCalledWith('test-channel');
            expect(logger.log).toHaveBeenCalledWith(expect.stringContaining('Stopping timer for channel'));
        });

        it('should handle errors when stopping timer', () => {
            timerService.stopTimer.mockImplementationOnce(() => {
                throw new Error('Test error');
            });

            gateway.stopTimer('test-channel');

            expect(logger.error).toHaveBeenCalledWith(expect.stringContaining('Error stopping timer for channel'));
        });
    });
});
