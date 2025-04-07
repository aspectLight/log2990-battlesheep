import { Test, TestingModule } from '@nestjs/testing';
import { Server, Socket } from 'socket.io';

import { MovementCompletedEvent, PlayerPositionUpdatedEvent } from '@app/modules/live-session/events/event-payloads';
import { PlayerEventType } from '@app/modules/live-session/events/event-types';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus/event-bus.service';
import { PlayerMovementFacadeService } from '@app/modules/live-session/services/player-movement-facade/player-movement-facade.service';
import { PlayerMovementRequestDto, PlayerSocketEvent, PositionUpdateType } from '@common/dtos/player-event.dto';
import { PlayerPositionGateway } from './player-position.gateway';

describe('PlayerPositionGateway', () => {
    let gateway: PlayerPositionGateway;
    let eventBus: EventBusService;
    let playerMovementService: PlayerMovementFacadeService;
    let server: Server;

    // Mock data
    const mockChannelId = 'channel123';
    const mockPlayerId = 'player123';
    const mockSocketId = 'socket123';
    const mockSubscription = { unsubscribe: jest.fn() };
    const mockDestination: GridCoordinate = { row: 5, col: 5 };
    const mockPosition: GridCoordinate = { row: 3, col: 3 };

    const mockSocket = {
        id: mockSocketId,
        join: jest.fn(),
        leave: jest.fn(),
    } as unknown as Socket;

    beforeEach(async () => {
        jest.clearAllMocks();

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                PlayerPositionGateway,
                {
                    provide: EventBusService,
                    useValue: {
                        on: jest.fn().mockReturnValue(mockSubscription),
                        emit: jest.fn(),
                        unsubscribeAll: jest.fn(),
                    },
                },
                {
                    provide: PlayerMovementFacadeService,
                    useValue: {
                        movePlayer: jest.fn(),
                    },
                },
            ],
        }).compile();

        gateway = module.get<PlayerPositionGateway>(PlayerPositionGateway);
        eventBus = module.get<EventBusService>(EventBusService);
        playerMovementService = module.get<PlayerMovementFacadeService>(PlayerMovementFacadeService);

        // Mock socket.io server
        server = {
            to: jest.fn().mockReturnValue({
                emit: jest.fn(),
            }),
        } as unknown as Server;

        // Set the private server property
        Object.defineProperty(gateway, 'server', { value: server });
    });

    describe('initialization and cleanup', () => {
        it('should subscribe to events on init', () => {
            // Act
            gateway.onModuleInit();

            // Assert
            expect(eventBus.on).toHaveBeenCalledWith(PlayerEventType.PositionUpdated, expect.any(Function), 'player-position-gateway');
            expect(eventBus.on).toHaveBeenCalledWith(PlayerEventType.MovementCompleted, expect.any(Function), 'player-position-gateway');
        });

        it('should clean up event listeners on destroy', () => {
            // Arrange
            const mockEventSub = { unsubscribe: jest.fn() };

            // Set the private eventSubscriptions property
            Object.defineProperty(gateway, 'eventSubscriptions', { value: new Set([mockEventSub]) });

            // Act
            gateway.onModuleDestroy();

            // Assert
            expect(mockEventSub.unsubscribe).toHaveBeenCalled();
            expect(eventBus.unsubscribeAll).toHaveBeenCalledWith('player-position-gateway');
        });
    });

    describe('handleMoveToPosition', () => {
        it('should process movement successfully and return success response', () => {
            // Arrange
            const movementRequest: PlayerMovementRequestDto = {
                channelId: mockChannelId,
                destination: mockDestination,
            };

            jest.spyOn(playerMovementService, 'movePlayer').mockReturnValue(true);

            // Set up the playerSockets map
            const playerSockets = new Map<string, string>();
            Object.defineProperty(gateway, 'playerSockets', { value: playerSockets });

            // Act
            const result = gateway.handleMoveToPosition(mockSocket, movementRequest);

            // Assert
            expect(playerMovementService.movePlayer).toHaveBeenCalledWith(mockChannelId, mockSocket.id, mockDestination);
            expect(result).toEqual({ success: true });
            expect(playerSockets.get(mockSocket.id)).toBe(mockSocket.id);
        });

        it('should return failure response when movement fails', () => {
            // Arrange
            const movementRequest: PlayerMovementRequestDto = {
                channelId: mockChannelId,
                destination: mockDestination,
            };

            jest.spyOn(playerMovementService, 'movePlayer').mockReturnValue(false);

            // Set up the playerSockets map
            const playerSockets = new Map<string, string>();
            Object.defineProperty(gateway, 'playerSockets', { value: playerSockets });

            // Act
            const result = gateway.handleMoveToPosition(mockSocket, movementRequest);

            // Assert
            expect(result).toEqual({ success: false });
            expect(playerSockets.get(mockSocket.id)).toBe(mockSocket.id);
        });
    });

    describe('event handlers', () => {
        it('should handle player position updates and broadcast to room', () => {
            // Arrange
            const positionUpdateEvent: PlayerPositionUpdatedEvent = {
                type: PlayerEventType.PositionUpdated,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                positionUpdate: {
                    row: 4,
                    col: 4,
                },
                updateType: PositionUpdateType.Movement,
            };

            // Get the event handler
            gateway.onModuleInit();
            const onSpy = jest.spyOn(eventBus, 'on');
            const eventHandler = onSpy.mock.calls[0][1]; // PositionUpdated handler is registered first

            // Act
            eventHandler(positionUpdateEvent);

            // Assert
            expect(server.to).toHaveBeenCalledWith(mockChannelId);
            expect(server.to(mockChannelId).emit).toHaveBeenCalledWith(PlayerSocketEvent.PositionUpdated, {
                channelId: mockChannelId,
                playerId: mockPlayerId,
                positionUpdate: positionUpdateEvent.positionUpdate,
                updateType: positionUpdateEvent.updateType,
            });
        });

        it('should handle movement completion and notify specific player if socket exists', () => {
            // Arrange
            const movementCompletedEvent: MovementCompletedEvent = {
                type: PlayerEventType.MovementCompleted,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                finalPosition: mockPosition,
            };

            // Set up the playerSockets map with the player ID
            const playerSockets = new Map<string, string>();
            playerSockets.set(mockPlayerId, mockSocketId);
            Object.defineProperty(gateway, 'playerSockets', { value: playerSockets });

            // Get the event handler
            gateway.onModuleInit();
            const onSpy = jest.spyOn(eventBus, 'on');
            const eventHandler = onSpy.mock.calls[1][1]; // MovementCompleted handler is registered second

            // Act
            eventHandler(movementCompletedEvent);

            // Assert
            expect(server.to).toHaveBeenCalledWith(mockSocketId);
            expect(server.to(mockSocketId).emit).toHaveBeenCalledWith(PlayerSocketEvent.MovementComplete, {
                channelId: mockChannelId,
                playerId: mockPlayerId,
                finalPosition: {
                    row: mockPosition.row,
                    col: mockPosition.col,
                },
            });
            expect(playerSockets.has(mockPlayerId)).toBe(false);
        });

        it('should broadcast to channel if no socket found for player', () => {
            // Arrange
            const movementCompletedEvent: MovementCompletedEvent = {
                type: PlayerEventType.MovementCompleted,
                channelId: mockChannelId,
                playerId: mockPlayerId,
                finalPosition: mockPosition,
            };

            // Set up an empty playerSockets map
            const playerSockets = new Map<string, string>();
            Object.defineProperty(gateway, 'playerSockets', { value: playerSockets });

            // Get the event handler
            gateway.onModuleInit();
            const onSpy = jest.spyOn(eventBus, 'on');
            const eventHandler = onSpy.mock.calls[1][1]; // MovementCompleted handler is registered second

            // Act
            eventHandler(movementCompletedEvent);

            // Assert
            expect(server.to).toHaveBeenCalledWith(mockChannelId);
            expect(server.to(mockChannelId).emit).toHaveBeenCalledWith(PlayerSocketEvent.MovementComplete, {
                channelId: mockChannelId,
                playerId: mockPlayerId,
                finalPosition: {
                    row: mockPosition.row,
                    col: mockPosition.col,
                },
            });
        });
    });
});
