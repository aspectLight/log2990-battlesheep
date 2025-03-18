import { PlayerEventType, PositionUpdateType } from '@app/modules/live-session/events/event-types';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { EventBusService } from '@app/modules/live-session/services/event-bus.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator.service';
import { MovementAnimationService } from '@app/modules/live-session/services/movement-animation.service';
import { PlayerMovementCoreService } from '@app/modules/live-session/services/player-movement-core.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { TileType } from '@common/enums/tile.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PlayerMovementFacadeService } from './player-movement-facade.service';

describe('PlayerMovementFacadeService', () => {
    let service: PlayerMovementFacadeService;
    let movementCore: jest.Mocked<PlayerMovementCoreService>;
    let movementAnimation: jest.Mocked<MovementAnimationService>;
    let eventBus: jest.Mocked<EventBusService>;
    let sessionOrchestrator: jest.Mocked<LiveSessionOrchestrator>;

    const mockChannelId = 'test-channel';
    const mockPlayerId = 'player1';

    const mockGridCoordinate: GridCoordinate = { row: 2, col: 3 };

    const mockPlayer: SessionParticipant = {
        id: mockPlayerId,
        name: 'Test Player',
        avatar: Avatar.BlueWarrior,
        hasAbandoned: false,
        spawnPoint: { row: 0, col: 0 },
        position: { row: 1, col: 1 },
        attributes: {
            [Attribute.Health]: 100,
            [Attribute.Attack]: 10,
            [Attribute.Defense]: 5,
            [Attribute.Speed]: 3,
        },
        maxAttributes: {
            [Attribute.Health]: 100,
            [Attribute.Attack]: 10,
            [Attribute.Defense]: 5,
            [Attribute.Speed]: 3,
        },
        attributeModifier: Attribute.Attack,
        combatsWon: 0,
        actionsPerRound: 1,
    };

    const mockSession: LiveSession = {
        channelId: mockChannelId,
        roomId: mockChannelId,
        hostId: 'host1',
        participants: [mockPlayer],
        config: {
            size: GameSize.Medium,
            numberOfPlayers: 1,
        },
        state: {
            currentTurnPlayerId: mockPlayerId,
            nextPlayerId: null,
            turnTimeRemaining: 30,
            activeParticipantCount: 1,
            debugModeEnabled: false,
        },
        worldMap: {
            size: GameSize.Medium,
            terrain: [[{ position: { row: 0, col: 0 }, type: null }]],
            objects: [],
        },
    };

    beforeEach(async () => {
        const loggerMock = {
            log: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
        } as Partial<Logger>;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                PlayerMovementFacadeService,
                {
                    provide: PlayerMovementCoreService,
                    useValue: {
                        handlePlayerTurnTransition: jest.fn(),
                        calculatePossibleMovesForPlayer: jest.fn(),
                        findRespawnPosition: jest.fn(),
                        updatePlayerPosition: jest.fn(),
                        validateAndCalculateMovementPath: jest.fn(),
                        updateMovementPoints: jest.fn(),
                    },
                },
                {
                    provide: MovementAnimationService,
                    useValue: {
                        cancelExistingMovement: jest.fn(),
                        emitPositionUpdated: jest.fn(),
                        emitMovementCompleted: jest.fn(),
                        startMovementAnimation: jest.fn(),
                    },
                },
                {
                    provide: EventBusService,
                    useValue: {
                        emit: jest.fn(),
                    },
                },
                {
                    provide: LiveSessionOrchestrator,
                    useValue: {
                        getSession: jest.fn(),
                    },
                },
                {
                    provide: Logger,
                    useValue: loggerMock,
                },
            ],
        }).compile();

        service = module.get<PlayerMovementFacadeService>(PlayerMovementFacadeService);
        movementCore = module.get(PlayerMovementCoreService) as jest.Mocked<PlayerMovementCoreService>;
        movementAnimation = module.get(MovementAnimationService) as jest.Mocked<MovementAnimationService>;
        eventBus = module.get(EventBusService) as jest.Mocked<EventBusService>;
        sessionOrchestrator = module.get(LiveSessionOrchestrator) as jest.Mocked<LiveSessionOrchestrator>;
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('handlePlayerTurnTransition', () => {
        it('should delegate to the movement core service', () => {
            const mockResult = {
                success: true,
                possibleMoves: [mockGridCoordinate],
                attributeUpdates: [],
            };
            movementCore.handlePlayerTurnTransition.mockReturnValue(mockResult);

            const result = service.handlePlayerTurnTransition(mockChannelId, mockPlayerId);

            expect(result).toBe(mockResult);
            expect(movementCore.handlePlayerTurnTransition).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
        });
    });

    describe('calculatePossibleMovesForPlayer', () => {
        it('should delegate to the movement core service', () => {
            const mockMoves = [mockGridCoordinate];
            movementCore.calculatePossibleMovesForPlayer.mockReturnValue(mockMoves);

            const result = service.calculatePossibleMovesForPlayer(mockChannelId, mockPlayerId);

            expect(result).toBe(mockMoves);
            expect(movementCore.calculatePossibleMovesForPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
        });
    });

    describe('handleCombatRespawn', () => {
        it('should successfully handle a combat respawn', () => {
            const allPlayers = [mockPlayer];
            const newPosition = { row: 2, col: 2 };
            const possibleMoves = [{ row: 3, col: 3 }];

            movementCore.findRespawnPosition.mockReturnValue({ success: true, newPosition });
            movementCore.updatePlayerPosition.mockReturnValue(true);
            movementCore.calculatePossibleMovesForPlayer.mockReturnValue(possibleMoves);

            const result = service.handleCombatRespawn(mockChannelId, mockPlayerId, allPlayers);

            expect(result).toEqual({ success: true, newPosition });
            expect(movementAnimation.cancelExistingMovement).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(movementCore.findRespawnPosition).toHaveBeenCalledWith(mockChannelId, mockPlayerId, allPlayers);
            expect(movementCore.updatePlayerPosition).toHaveBeenCalledWith(mockChannelId, mockPlayerId, newPosition);
            expect(movementAnimation.emitPositionUpdated).toHaveBeenCalledWith(
                mockChannelId,
                mockPlayerId,
                newPosition,
                PositionUpdateType.CombatRespawn,
            );
            expect(movementAnimation.emitMovementCompleted).toHaveBeenCalledWith(mockChannelId, mockPlayerId, newPosition, possibleMoves);
        });

        it('should fail if respawn position cannot be found', () => {
            const allPlayers = [mockPlayer];

            movementCore.findRespawnPosition.mockReturnValue({ success: false });

            const result = service.handleCombatRespawn(mockChannelId, mockPlayerId, allPlayers);

            expect(result).toEqual({ success: false });
            expect(movementCore.updatePlayerPosition).not.toHaveBeenCalled();
            expect(movementAnimation.emitPositionUpdated).not.toHaveBeenCalled();
        });

        it('should fail if player position update fails', () => {
            const allPlayers = [mockPlayer];
            const newPosition = { row: 2, col: 2 };

            movementCore.findRespawnPosition.mockReturnValue({ success: true, newPosition });
            movementCore.updatePlayerPosition.mockReturnValue(false);

            const result = service.handleCombatRespawn(mockChannelId, mockPlayerId, allPlayers);

            expect(result).toEqual({ success: false });
            expect(movementAnimation.emitPositionUpdated).not.toHaveBeenCalled();
        });
    });

    describe('movePlayer', () => {
        describe('in normal mode', () => {
            beforeEach(() => {
                const normalSession = { ...mockSession, state: { ...mockSession.state, debugModeEnabled: false } };
                sessionOrchestrator.getSession.mockReturnValue(normalSession);
            });

            it('should successfully process regular movement', () => {
                const destination = { row: 3, col: 3 };
                const path = [mockGridCoordinate, { row: 2, col: 2 }, destination];

                movementCore.validateAndCalculateMovementPath.mockReturnValue({
                    valid: true,
                    path,
                    cost: 2,
                    newMovementPoints: 1,
                });

                movementCore.updateMovementPoints.mockReturnValue(true);

                const result = service.movePlayer(mockChannelId, mockPlayerId, destination);

                expect(result).toBe(true);
                expect(movementAnimation.cancelExistingMovement).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
                expect(sessionOrchestrator.getSession).toHaveBeenCalledWith(mockChannelId);
                expect(movementCore.validateAndCalculateMovementPath).toHaveBeenCalledWith(mockChannelId, mockPlayerId, destination);
                expect(movementCore.updateMovementPoints).toHaveBeenCalledWith(mockChannelId, mockPlayerId, 1);
                expect(eventBus.emit).toHaveBeenCalledWith(PlayerEventType.AttributeUpdated, expect.anything());
                expect(movementAnimation.startMovementAnimation).toHaveBeenCalled();
            });

            it('should fail if session is not found', () => {
                sessionOrchestrator.getSession.mockReturnValue(null);

                const result = service.movePlayer(mockChannelId, mockPlayerId, mockGridCoordinate);

                expect(result).toBe(false);
                expect(movementCore.validateAndCalculateMovementPath).not.toHaveBeenCalled();
            });

            it('should fail if movement path is invalid', () => {
                movementCore.validateAndCalculateMovementPath.mockReturnValue({
                    valid: false,
                });

                const result = service.movePlayer(mockChannelId, mockPlayerId, mockGridCoordinate);

                expect(result).toBe(false);
                expect(movementCore.updateMovementPoints).not.toHaveBeenCalled();
            });

            it('should fail if path is empty', () => {
                movementCore.validateAndCalculateMovementPath.mockReturnValue({
                    valid: true,
                    path: [],
                });

                const result = service.movePlayer(mockChannelId, mockPlayerId, mockGridCoordinate);

                expect(result).toBe(false);
                expect(movementCore.updateMovementPoints).not.toHaveBeenCalled();
            });

            it('should fail if movement points calculation failed', () => {
                movementCore.validateAndCalculateMovementPath.mockReturnValue({
                    valid: true,
                    path: [mockGridCoordinate],
                });

                const result = service.movePlayer(mockChannelId, mockPlayerId, mockGridCoordinate);

                expect(result).toBe(false);
                expect(movementCore.updateMovementPoints).not.toHaveBeenCalled();
            });

            it('should fail if updating movement points fails', () => {
                movementCore.validateAndCalculateMovementPath.mockReturnValue({
                    valid: true,
                    path: [mockGridCoordinate],
                    cost: 1,
                    newMovementPoints: 2,
                });

                movementCore.updateMovementPoints.mockReturnValue(false);

                const result = service.movePlayer(mockChannelId, mockPlayerId, mockGridCoordinate);

                expect(result).toBe(false);
                expect(eventBus.emit).not.toHaveBeenCalled();
            });

            it('should handle errors gracefully', () => {
                movementCore.validateAndCalculateMovementPath.mockImplementation(() => {
                    throw new Error('Test error');
                });

                const result = service.movePlayer(mockChannelId, mockPlayerId, mockGridCoordinate);

                expect(result).toBe(false);
            });
        });

        describe('in debug mode', () => {
            beforeEach(() => {
                const debugSession = { ...mockSession, state: { ...mockSession.state, debugModeEnabled: true } };
                sessionOrchestrator.getSession.mockReturnValue(debugSession);
            });

            it('should successfully teleport a player in debug mode', () => {
                const destination = { row: 2, col: 2 };

                // Clone the mock player and session to update for this test
                const debugPlayer = { ...mockPlayer };

                const debugSession = {
                    ...mockSession,
                    state: {
                        ...mockSession.state,
                        debugModeEnabled: true,
                    },
                    worldMap: {
                        ...mockSession.worldMap,
                        terrain: [
                            [
                                { position: { row: 0, col: 0 }, type: TileType.Grass },
                                { position: { row: 0, col: 1 }, type: TileType.Grass },
                                { position: { row: 0, col: 2 }, type: TileType.Grass },
                                { position: { row: 0, col: 3 }, type: TileType.Grass },
                            ],
                            [
                                { position: { row: 1, col: 0 }, type: TileType.Grass },
                                { position: { row: 1, col: 1 }, type: TileType.Grass },
                                { position: { row: 1, col: 2 }, type: TileType.Grass },
                                { position: { row: 1, col: 3 }, type: TileType.Grass },
                            ],
                            [
                                { position: { row: 2, col: 0 }, type: TileType.Grass },
                                { position: { row: 2, col: 1 }, type: TileType.Grass },
                                { position: { row: 2, col: 2 }, type: TileType.Grass },
                                { position: { row: 2, col: 3 }, type: TileType.Grass },
                            ],
                            [
                                { position: { row: 3, col: 0 }, type: TileType.Grass },
                                { position: { row: 3, col: 1 }, type: TileType.Grass },
                                { position: { row: 3, col: 2 }, type: TileType.Grass },
                                { position: { row: 3, col: 3 }, type: TileType.Grass },
                            ],
                        ],
                        objects: [],
                    },
                    participants: [debugPlayer],
                };

                sessionOrchestrator.getSession.mockReturnValue(debugSession);
                movementCore.updatePlayerPosition.mockReturnValue(true);

                const result = service.movePlayer(mockChannelId, mockPlayerId, destination);

                expect(result).toBe(true);
                expect(movementCore.updatePlayerPosition).toHaveBeenCalledWith(mockChannelId, mockPlayerId, destination);
                expect(eventBus.emit).toHaveBeenCalledWith(PlayerEventType.PositionUpdated, expect.any(Object));
                expect(eventBus.emit).toHaveBeenCalledWith(PlayerEventType.MovementCompleted, expect.any(Object));
            });

            it('should fail teleport if destination is out of bounds', () => {
                const outOfBoundsDestination = { row: 10, col: 10 };

                const result = service.movePlayer(mockChannelId, mockPlayerId, outOfBoundsDestination);

                expect(result).toBe(false);
                expect(movementCore.updatePlayerPosition).not.toHaveBeenCalled();
            });

            it('should fail teleport if destination is occupied by another player', () => {
                const destination = { row: 3, col: 3 };

                const sessionWithMultiplePlayers = {
                    ...mockSession,
                    state: { ...mockSession.state, debugModeEnabled: true },
                    worldMap: {
                        ...mockSession.worldMap,
                        terrain: [
                            [null, null, null, null],
                            [null, null, null, null],
                            [null, null, null, null],
                            [null, null, null, null],
                        ],
                    },
                    participants: [mockPlayer, { ...mockPlayer, id: 'player2', position: destination }],
                };

                sessionOrchestrator.getSession.mockReturnValue(sessionWithMultiplePlayers);

                const result = service.movePlayer(mockChannelId, mockPlayerId, destination);

                expect(result).toBe(false);
                expect(movementCore.updatePlayerPosition).not.toHaveBeenCalled();
            });

            it('should fail teleport if player position update fails', () => {
                const destination = { row: 3, col: 3 };

                const debugSession = {
                    ...mockSession,
                    state: { ...mockSession.state, debugModeEnabled: true },
                    worldMap: {
                        ...mockSession.worldMap,
                        terrain: [
                            [null, null, null, null],
                            [null, null, null, null],
                            [null, null, null, null],
                            [null, null, null, null],
                        ],
                    },
                };
                sessionOrchestrator.getSession.mockReturnValue(debugSession);

                movementCore.updatePlayerPosition.mockReturnValue(false);

                const result = service.movePlayer(mockChannelId, mockPlayerId, destination);

                expect(result).toBe(false);
                expect(eventBus.emit).not.toHaveBeenCalled();
            });
        });
    });
});
