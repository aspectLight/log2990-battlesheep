import { PlayerAbandonmentType } from '@app/modules/live-session/events/event-types';
import { LiveSession, SessionState } from '@app/modules/live-session/models/session.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator.service';
import { PlayerAbandonmentService } from '@app/modules/live-session/services/player-abandonment.service';
import { DebugModeEventType } from '@common/dto/debug-event.dto';
import { PlayerAbandonmentRequestDto, PlayerSocketEvent } from '@common/dto/player-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { PlayerAbandonmentGateway } from './player-abandonment.gateway';

describe('PlayerAbandonmentGateway', () => {
    let gateway: PlayerAbandonmentGateway;
    let playerAbandonmentService: jest.Mocked<PlayerAbandonmentService>;
    let eventBus: jest.Mocked<EventBusService>;
    let sessionOrchestrator: jest.Mocked<LiveSessionOrchestrator>;
    let server: jest.Mocked<Server>;
    let mockSocket: Socket;
    let logger: { log: jest.Mock; warn: jest.Mock; error: jest.Mock; debug: jest.Mock };

    // Mock data
    const mockChannelId = 'test-channel';
    const mockPlayerId = 'test-player';
    const mockHostId = 'host-player';

    const mockPlayerAttributes = {
        [Attribute.Attack]: 10,
        [Attribute.Defense]: 5,
        [Attribute.Health]: 100,
        [Attribute.Speed]: 3,
    };

    const mockAbandonmentRequest: PlayerAbandonmentRequestDto = {
        channelId: mockChannelId,
        playerId: mockPlayerId,
    };

    const mockSessionState: SessionState = {
        debugModeEnabled: false,
        currentTurnPlayerId: 'some-player',
        nextPlayerId: null,
        turnTimeRemaining: 30,
        activeParticipantCount: 2,
    };

    const mockSession: LiveSession = {
        channelId: mockChannelId,
        roomId: 'room-123',
        hostId: mockHostId,
        config: {
            size: GameSize.Small,
            numberOfPlayers: 4,
        },
        state: mockSessionState,
        participants: [],
        worldMap: { tiles: [], objects: [] } as any,
    };

    const mockAbandonedPlayer = {
        id: mockPlayerId,
        attributes: mockPlayerAttributes,
        hasAbandoned: true,
    };

    // Socket factory
    const createMockSocket = (id: string): Socket => {
        return {
            id,
            join: jest.fn(),
            emit: jest.fn(),
            to: jest.fn().mockReturnThis(),
            leave: jest.fn(),
            handshake: {},
            rooms: new Set(),
            data: {},
            disconnect: jest.fn(),
        } as unknown as Socket;
    };

    beforeEach(async () => {
        logger = {
            log: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
            debug: jest.fn(),
        };

        jest.spyOn(Logger.prototype, 'log').mockImplementation(logger.log);
        jest.spyOn(Logger.prototype, 'warn').mockImplementation(logger.warn);
        jest.spyOn(Logger.prototype, 'error').mockImplementation(logger.error);
        jest.spyOn(Logger.prototype, 'debug').mockImplementation(logger.debug);

        mockSocket = createMockSocket(mockPlayerId);

        server = {
            to: jest.fn().mockReturnThis(),
            emit: jest.fn(),
        } as unknown as jest.Mocked<Server>;

        playerAbandonmentService = {
            handlePlayerAbandonment: jest.fn().mockReturnValue(true),
            getAbandonedPlayer: jest.fn().mockReturnValue(mockAbandonedPlayer),
        } as unknown as jest.Mocked<PlayerAbandonmentService>;

        eventBus = {
            on: jest.fn().mockReturnValue({ unsubscribe: jest.fn() }),
            emit: jest.fn(),
            unsubscribeAll: jest.fn(),
        } as unknown as jest.Mocked<EventBusService>;

        sessionOrchestrator = {
            getSession: jest.fn().mockReturnValue({ ...mockSession }),
            updateSession: jest.fn(),
        } as unknown as jest.Mocked<LiveSessionOrchestrator>;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                PlayerAbandonmentGateway,
                {
                    provide: PlayerAbandonmentService,
                    useValue: playerAbandonmentService,
                },
                {
                    provide: EventBusService,
                    useValue: eventBus,
                },
                {
                    provide: LiveSessionOrchestrator,
                    useValue: sessionOrchestrator,
                },
            ],
        }).compile();

        gateway = module.get<PlayerAbandonmentGateway>(PlayerAbandonmentGateway);
        // Inject the server
        (gateway as any).server = server;

        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(gateway).toBeDefined();
    });

    it('should initialize correctly', () => {
        gateway.afterInit();
        expect(logger.log).toHaveBeenCalledWith('Player Abandonment Gateway initialized');
    });

    it('should set up event listeners on module init', () => {
        gateway.onModuleInit();
        expect(eventBus.on).toHaveBeenCalledWith(PlayerAbandonmentType.PlayerAbandoned, expect.any(Function), 'player-abandonment-gateway');
        expect(logger.log).toHaveBeenCalledWith('Player abandonment event listeners set up');
    });

    it('should clean up event listeners on module destroy', () => {
        gateway.onModuleDestroy();
        expect(eventBus.unsubscribeAll).toHaveBeenCalledWith('player-abandonment-gateway');
        expect(logger.log).toHaveBeenCalledWith('Player abandonment gateway cleaned up');
    });

    describe('handlePlayerAbandon', () => {
        it('should successfully process voluntary abandonment', () => {
            const result = gateway.handlePlayerAbandon(mockSocket, mockAbandonmentRequest);

            expect(result).toBe(true);
            expect(playerAbandonmentService.handlePlayerAbandonment).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(mockSocket.leave).toHaveBeenCalledWith(mockChannelId);
            expect(logger.log).toHaveBeenCalledWith(`Player ${mockPlayerId} disconnected from channel ${mockChannelId} due to abandonment`);
        });

        it('should fail with invalid request - missing playerId', () => {
            const invalidRequest = { channelId: mockChannelId };
            const result = gateway.handlePlayerAbandon(mockSocket, invalidRequest as PlayerAbandonmentRequestDto);

            expect(result).toBe(false);
            expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('Invalid abandonment request'));
            expect(playerAbandonmentService.handlePlayerAbandonment).not.toHaveBeenCalled();
        });

        it('should fail with invalid request - missing channelId', () => {
            const invalidRequest = { playerId: mockPlayerId };
            const result = gateway.handlePlayerAbandon(mockSocket, invalidRequest as PlayerAbandonmentRequestDto);

            expect(result).toBe(false);
            expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('Invalid abandonment request'));
            expect(playerAbandonmentService.handlePlayerAbandonment).not.toHaveBeenCalled();
        });

        it('should handle service failure', () => {
            playerAbandonmentService.handlePlayerAbandonment.mockReturnValueOnce(false);
            const result = gateway.handlePlayerAbandon(mockSocket, mockAbandonmentRequest);

            expect(result).toBe(false);
            expect(playerAbandonmentService.handlePlayerAbandonment).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('Failed to process voluntary abandonment'));
        });

        it('should handle exceptions gracefully', () => {
            // Mock implementation that throws an error
            const errorSpy = jest.spyOn(playerAbandonmentService, 'handlePlayerAbandonment').mockImplementationOnce(() => {
                throw new Error('Test error');
            });

            const loggerSpy = jest.spyOn(logger, 'error');

            const result = gateway.handlePlayerAbandon(mockSocket, mockAbandonmentRequest);

            expect(result).toBe(false);
            expect(loggerSpy).toHaveBeenCalled();

            // Restore the original implementations
            errorSpy.mockRestore();
            loggerSpy.mockRestore();
        });

        it('should disable debug mode when host abandons with debug mode enabled', () => {
            // Create a host socket
            const hostSocket = createMockSocket(mockHostId);

            // Set up session with debug mode enabled
            const debugEnabledSession = {
                ...mockSession,
                hostId: mockHostId,
                state: {
                    ...mockSession.state,
                    debugModeEnabled: true,
                },
            };

            sessionOrchestrator.getSession.mockReturnValueOnce(debugEnabledSession);

            const hostRequest = {
                channelId: mockChannelId,
                playerId: mockHostId,
            };

            gateway.handlePlayerAbandon(hostSocket, hostRequest);

            // Should broadcast debug mode disabled
            expect(server.to).toHaveBeenCalledWith(mockChannelId);
            expect(server.emit).toHaveBeenCalledWith(
                DebugModeEventType.DebugModeChanged,
                expect.objectContaining({
                    channelId: mockChannelId,
                    debugModeEnabled: false,
                }),
            );
        });
    });

    describe('event handling', () => {
        it('should broadcast abandonment attributes when player abandonment event is received', () => {
            gateway.onModuleInit(); // Set up listeners

            // Get the event handler function
            const eventHandler = eventBus.on.mock.calls[0][1];

            // Call the handler with mock data
            const mockEvent = {
                type: PlayerAbandonmentType.PlayerAbandoned,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                isCurrentTurnPlayer: false,
            };

            eventHandler(mockEvent);

            // Should retrieve abandonment data
            expect(playerAbandonmentService.getAbandonedPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId);

            // Should broadcast to channel
            expect(server.to).toHaveBeenCalledWith(mockChannelId);
            expect(server.emit).toHaveBeenCalledWith(
                PlayerSocketEvent.AbandonmentUpdated,
                expect.objectContaining({
                    channelId: mockChannelId,
                    playerId: mockPlayerId,
                    attributes: mockPlayerAttributes,
                    hasAbandoned: true,
                }),
            );
        });

        it('should handle player not found during event handling', () => {
            playerAbandonmentService.getAbandonedPlayer.mockReturnValueOnce(null);

            // Get the event handler function after setting up listeners
            gateway.onModuleInit();
            const eventHandler = eventBus.on.mock.calls[0][1];

            // Call the handler with mock data
            const mockEvent = {
                type: PlayerAbandonmentType.PlayerAbandoned,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                isCurrentTurnPlayer: false,
            };

            eventHandler(mockEvent);

            expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('Could not find abandoned player data'));
            expect(server.emit).not.toHaveBeenCalled();
        });
    });

    describe('handlePlayerAbandonedEvent', () => {
        it('should handle player abandoned event', () => {
            const mockAbandonedEvent = {
                type: PlayerAbandonmentType.PlayerAbandoned,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                isCurrentTurnPlayer: false,
            };

            // Mock the private method
            const eventHandler = jest.fn();
            gateway['handlePlayerAbandonedEvent'] = eventHandler;

            gateway.onModuleInit();

            // Get the callback function that was registered with eventBus.on
            const callback = eventBus.on.mock.calls[0][1];
            callback(mockAbandonedEvent);

            expect(eventHandler).toHaveBeenCalledWith(mockAbandonedEvent);
        });

        it('should handle errors during event processing', () => {
            // Mock the error handler directly
            const errorSpy = jest.spyOn(logger, 'error');

            // Directly call the handleError method (which is private, so we need to cast)
            (gateway as any).handleError('Error handling player abandoned event', new Error('Test error'));

            // Verify error was logged
            expect(errorSpy).toHaveBeenCalled();

            errorSpy.mockRestore();
        });
    });
});
