import { MovementCompletedEvent, PlayerPositionUpdatedEvent } from '@app/modules/live-session/events/event-payloads';
import { PlayerEventType } from '@app/modules/live-session/events/event-types';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { PlayerMovementFacadeService } from '@app/modules/live-session/services/player-movement-facade.service';
import { PlayerPositionEventDto, PlayerSocketEvent, PositionUpdateType } from '@common/dto/player-event.dto';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';
import { PlayerPositionGateway } from './player-position.gateway';

describe('PlayerPositionGateway', () => {
    let gateway: PlayerPositionGateway;
    let eventBus: jest.Mocked<EventBusService>;
    let playerMovementService: jest.Mocked<PlayerMovementFacadeService>;
    let server: jest.Mocked<Server>;
    let mockSocket: Socket;
    let logger: { log: jest.Mock; warn: jest.Mock; error: jest.Mock; debug: jest.Mock };

    // Mock data
    const mockChannelId = 'test-channel';
    const mockPlayerId = 'test-player';
    const mockDestination = { row: 5, col: 7 };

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

        playerMovementService = {
            movePlayer: jest.fn().mockReturnValue(true),
        } as unknown as jest.Mocked<PlayerMovementFacadeService>;

        eventBus = {
            on: jest.fn().mockReturnValue({ unsubscribe: jest.fn() }),
            emit: jest.fn(),
            unsubscribeAll: jest.fn(),
        } as unknown as jest.Mocked<EventBusService>;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                PlayerPositionGateway,
                {
                    provide: EventBusService,
                    useValue: eventBus,
                },
                {
                    provide: PlayerMovementFacadeService,
                    useValue: playerMovementService,
                },
            ],
        }).compile();

        gateway = module.get<PlayerPositionGateway>(PlayerPositionGateway);
        // Inject the server
        (gateway as any).server = server;

        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(gateway).toBeDefined();
    });

    describe('handleMoveToPosition', () => {
        it('should process valid movement request successfully', () => {
            const movementRequest = {
                channelId: mockChannelId,
                destination: mockDestination,
            };

            const result = gateway.handleMoveToPosition(mockSocket, movementRequest);

            expect(result).toEqual({ success: true });
            expect(playerMovementService.movePlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId, mockDestination);
            expect(logger.log).toHaveBeenCalledWith(expect.stringContaining('Movement request accepted'));
        });

        it('should reject request with missing channelId', () => {
            const invalidRequest = {
                destination: mockDestination,
            };

            const result = gateway.handleMoveToPosition(mockSocket, invalidRequest as any);

            expect(result).toEqual({ success: false });
            expect(playerMovementService.movePlayer).not.toHaveBeenCalled();
            expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('Movement request rejected'));
        });

        it('should reject request with invalid destination', () => {
            const invalidRequest = {
                channelId: mockChannelId,
                destination: null,
            };

            const result = gateway.handleMoveToPosition(mockSocket, invalidRequest as any);

            expect(result).toEqual({ success: false });
            expect(playerMovementService.movePlayer).not.toHaveBeenCalled();
            expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('Movement request rejected'));
        });

        it('should handle movement service failure', () => {
            playerMovementService.movePlayer.mockReturnValueOnce(false);

            const movementRequest = {
                channelId: mockChannelId,
                destination: mockDestination,
            };

            const result = gateway.handleMoveToPosition(mockSocket, movementRequest);

            expect(result).toEqual({ success: false });
            expect(playerMovementService.movePlayer).toHaveBeenCalled();
            expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('Movement failed for player'));
        });

        it('should handle exceptions gracefully', () => {
            playerMovementService.movePlayer.mockImplementationOnce(() => {
                throw new Error('Test error');
            });

            const movementRequest = {
                channelId: mockChannelId,
                destination: mockDestination,
            };

            const result = gateway.handleMoveToPosition(mockSocket, movementRequest);

            expect(result).toEqual({ success: false });
            expect(logger.error).toHaveBeenCalledWith(expect.stringContaining('Error in player movement service for player'));
        });
    });

    describe('lifecycle methods', () => {
        it('should set up event listeners on module init', () => {
            gateway.onModuleInit();

            expect(eventBus.on).toHaveBeenCalledWith(PlayerEventType.PositionUpdated, expect.any(Function), 'player-position-gateway');
            expect(eventBus.on).toHaveBeenCalledWith(PlayerEventType.MovementCompleted, expect.any(Function), 'player-position-gateway');
            expect(logger.log).toHaveBeenCalledWith('Player position event listeners set up');
        });

        it('should clean up event listeners on module destroy', () => {
            gateway.onModuleDestroy();

            expect(eventBus.unsubscribeAll).toHaveBeenCalledWith('player-position-gateway');
            expect(logger.log).toHaveBeenCalledWith('Player position gateway cleaned up');
        });

        it('should handle errors during initialization', () => {
            eventBus.on.mockImplementationOnce(() => {
                throw new Error('Init error');
            });

            gateway.onModuleInit();

            expect(logger.error).toHaveBeenCalledWith(expect.stringContaining('Failed to initialize player position event listeners'));
        });

        it('should handle errors during cleanup', () => {
            eventBus.unsubscribeAll.mockImplementationOnce(() => {
                throw new Error('Cleanup error');
            });

            gateway.onModuleDestroy();

            expect(logger.error).toHaveBeenCalledWith(expect.stringContaining('Error cleaning up event listeners'));
        });
    });

    describe('event handling', () => {
        it('should handle position update events and broadcast to clients', () => {
            // Setup
            gateway.onModuleInit();

            // Get the event handler
            const eventHandler = eventBus.on.mock.calls[0][1];

            // Create a position updated event
            const positionEvent: PlayerPositionUpdatedEvent = {
                type: PlayerEventType.PositionUpdated,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                positionUpdate: { row: 3, col: 4 },
                updateType: PositionUpdateType.Movement,
            };

            // Call the handler
            eventHandler(positionEvent);

            // Verify server broadcast
            expect(server.to).toHaveBeenCalledWith(mockChannelId);
            expect(server.emit).toHaveBeenCalledWith(
                PlayerSocketEvent.PositionUpdated,
                expect.objectContaining<PlayerPositionEventDto>({
                    channelId: mockChannelId,
                    playerId: mockPlayerId,
                    positionUpdate: { row: 3, col: 4 },
                    updateType: PositionUpdateType.Movement,
                }),
            );
            expect(logger.log).toHaveBeenCalledWith(expect.stringContaining('Broadcast position update for player'));
        });

        it('should handle movement completed events and notify clients', () => {
            // Setup
            gateway.onModuleInit();

            // Get the event handler for movement completed events
            const eventHandler = eventBus.on.mock.calls.find((call) => call[0] === PlayerEventType.MovementCompleted)[1];

            // Create mock player sockets map with the player ID
            (gateway as any).playerSockets.set(mockPlayerId, mockPlayerId);

            // Create a movement completed event
            const movementEvent: MovementCompletedEvent = {
                type: PlayerEventType.MovementCompleted,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                finalPosition: { row: 5, col: 7 },
                possiblePositions: [
                    { row: 4, col: 7 },
                    { row: 5, col: 7 },
                ],
            };

            // Call the handler
            eventHandler(movementEvent);

            // Verify server notification
            expect(server.to).toHaveBeenCalledWith(mockPlayerId);
            expect(server.emit).toHaveBeenCalledWith(
                PlayerSocketEvent.MovementComplete,
                expect.objectContaining({
                    channelId: mockChannelId,
                    playerId: mockPlayerId,
                    finalPosition: { row: 5, col: 7 },
                    possiblePositions: [
                        { row: 4, col: 7 },
                        { row: 5, col: 7 },
                    ],
                }),
            );
            expect(logger.log).toHaveBeenCalledWith(expect.stringContaining('Notified player'));
        });

        it('should handle position update errors gracefully', () => {
            // Setup
            gateway.onModuleInit();

            // Get the event handler
            const eventHandler = eventBus.on.mock.calls[0][1];

            // Force an error during broadcast
            server.to.mockImplementationOnce(() => {
                throw new Error('Broadcast error');
            });

            // Create a position updated event
            const positionEvent: PlayerPositionUpdatedEvent = {
                type: PlayerEventType.PositionUpdated,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                positionUpdate: { row: 3, col: 4 },
                updateType: PositionUpdateType.Movement,
            };

            // Call the handler
            eventHandler(positionEvent);

            // Verify error handling
            expect(logger.error).toHaveBeenCalledWith(expect.stringContaining('Error handling position update for player'));
        });

        it('should fall back to channel broadcast if player socket not found', () => {
            // Setup
            gateway.onModuleInit();

            // Get the event handler for movement completed events
            const eventHandler = eventBus.on.mock.calls.find((call) => call[0] === PlayerEventType.MovementCompleted)[1];

            // Create a movement completed event (without setting up playerSockets map)
            const movementEvent: MovementCompletedEvent = {
                type: PlayerEventType.MovementCompleted,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                finalPosition: { row: 5, col: 7 },
                possiblePositions: [
                    { row: 4, col: 7 },
                    { row: 5, col: 7 },
                ],
            };

            // Call the handler
            eventHandler(movementEvent);

            // Verify fallback to channel broadcast
            expect(server.to).toHaveBeenCalledWith(mockChannelId);
            expect(server.emit).toHaveBeenCalledWith(PlayerSocketEvent.MovementComplete, expect.any(Object));
            expect(logger.warn).toHaveBeenCalledWith(expect.stringContaining('Player socket not found, broadcasting movement completion to channel'));
        });
    });
});
