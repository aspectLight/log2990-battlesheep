import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { GridPositionService } from '@app/modules/live-session/services/grid-position.service';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator.service';
import { MovementCalculatorService } from '@app/modules/live-session/services/movement-calculator.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PlayerMovementCoreService } from './player-movement-core.service';

describe('PlayerMovementCoreService', () => {
    let service: PlayerMovementCoreService;
    let sessionOrchestrator: jest.Mocked<LiveSessionOrchestrator>;
    let playerManager: jest.Mocked<PlayerManager>;
    let movementCalculator: jest.Mocked<MovementCalculatorService>;
    let gridPosition: jest.Mocked<GridPositionService>;

    const mockChannelId = 'test-channel';
    const mockPlayerId = 'player1';

    const mockPosition: GridCoordinate = { row: 1, col: 1 };
    const mockDestination: GridCoordinate = { row: 2, col: 2 };

    const mockPlayer: SessionParticipant = {
        id: mockPlayerId,
        name: 'Test Player',
        avatar: Avatar.BlueWarrior,
        hasAbandoned: false,
        spawnPoint: { row: 0, col: 0 },
        position: mockPosition,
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
            debug: jest.fn(),
            error: jest.fn(),
        } as Partial<Logger>;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                PlayerMovementCoreService,
                {
                    provide: LiveSessionOrchestrator,
                    useValue: {
                        getSession: jest.fn(),
                    },
                },
                {
                    provide: PlayerManager,
                    useValue: {
                        getPlayer: jest.fn(),
                        updatePosition: jest.fn(),
                        updateMovementPoints: jest.fn(),
                    },
                },
                {
                    provide: MovementCalculatorService,
                    useValue: {
                        calculatePossibleMoves: jest.fn(),
                        findPath: jest.fn(),
                    },
                },
                {
                    provide: GridPositionService,
                    useValue: {
                        findRespawnPosition: jest.fn(),
                    },
                },
                {
                    provide: Logger,
                    useValue: loggerMock,
                },
            ],
        }).compile();

        service = module.get<PlayerMovementCoreService>(PlayerMovementCoreService);
        sessionOrchestrator = module.get(LiveSessionOrchestrator) as jest.Mocked<LiveSessionOrchestrator>;
        playerManager = module.get(PlayerManager) as jest.Mocked<PlayerManager>;
        movementCalculator = module.get(MovementCalculatorService) as jest.Mocked<MovementCalculatorService>;
        gridPosition = module.get(GridPositionService) as jest.Mocked<GridPositionService>;
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('handlePlayerTurnTransition', () => {
        it('should successfully handle player turn transition', () => {
            const possibleMoves = [mockDestination];

            sessionOrchestrator.getSession.mockReturnValue(mockSession);
            playerManager.getPlayer.mockReturnValue(mockPlayer);
            movementCalculator.calculatePossibleMoves.mockReturnValue(possibleMoves);

            const result = service.handlePlayerTurnTransition(mockChannelId, mockPlayerId);

            expect(result.success).toBe(true);
            expect(result.possibleMoves).toBe(possibleMoves);
            expect(result.attributeUpdates).toHaveLength(Object.keys(Attribute).length);

            // Verify each attribute update matches expectation
            result.attributeUpdates.forEach((update) => {
                expect(update.channelId).toBe(mockChannelId);
                expect(update.playerId).toBe(mockPlayerId);
                expect(update.newValue).toBe(mockPlayer.maxAttributes[update.attributeType]);
            });
        });

        it('should fail when player is not found', () => {
            playerManager.getPlayer.mockReturnValue(null);

            const result = service.handlePlayerTurnTransition(mockChannelId, mockPlayerId);

            expect(result.success).toBe(false);
            expect(result.possibleMoves).toEqual([]);
            expect(result.attributeUpdates).toEqual([]);
        });

        it('should fail when session is not found', () => {
            playerManager.getPlayer.mockReturnValue(mockPlayer);
            sessionOrchestrator.getSession.mockReturnValue(null);

            const result = service.handlePlayerTurnTransition(mockChannelId, mockPlayerId);

            expect(result.success).toBe(false);
            expect(result.possibleMoves).toEqual([]);
            expect(result.attributeUpdates).toEqual([]);
        });
    });

    describe('calculatePossibleMovesForPlayer', () => {
        it('should return possible moves when session and player exist', () => {
            const possibleMoves = [mockDestination];

            sessionOrchestrator.getSession.mockReturnValue(mockSession);
            movementCalculator.calculatePossibleMoves.mockReturnValue(possibleMoves);

            const result = service.calculatePossibleMovesForPlayer(mockChannelId, mockPlayerId);

            expect(result).toBe(possibleMoves);
            expect(movementCalculator.calculatePossibleMoves).toHaveBeenCalled();
        });

        it('should return empty array when session does not exist', () => {
            sessionOrchestrator.getSession.mockReturnValue(null);

            const result = service.calculatePossibleMovesForPlayer(mockChannelId, mockPlayerId);

            expect(result).toEqual([]);
            expect(movementCalculator.calculatePossibleMoves).not.toHaveBeenCalled();
        });
    });

    describe('findRespawnPosition', () => {
        it('should successfully find respawn position', () => {
            const respawnPosition = { row: 3, col: 3 };
            gridPosition.findRespawnPosition.mockReturnValue(respawnPosition);

            const result = service.findRespawnPosition(mockChannelId, mockPlayerId, [mockPlayer]);

            expect(result.success).toBe(true);
            expect(result.newPosition).toBe(respawnPosition);
            expect(gridPosition.findRespawnPosition).toHaveBeenCalledWith(mockPlayer.spawnPoint, [mockPlayer]);
        });

        it('should fail when player is not found', () => {
            const result = service.findRespawnPosition(mockChannelId, 'non-existent', [mockPlayer]);

            expect(result.success).toBe(false);
            expect(result.newPosition).toBeUndefined();
            expect(gridPosition.findRespawnPosition).not.toHaveBeenCalled();
        });
    });

    describe('updatePlayerPosition', () => {
        it('should delegate to player manager', () => {
            playerManager.updatePosition.mockReturnValue(true);

            const result = service.updatePlayerPosition(mockChannelId, mockPlayerId, mockDestination);

            expect(result).toBe(true);
            expect(playerManager.updatePosition).toHaveBeenCalledWith(mockChannelId, mockPlayerId, mockDestination);
        });

        it('should return false when player manager update fails', () => {
            playerManager.updatePosition.mockReturnValue(false);

            const result = service.updatePlayerPosition(mockChannelId, mockPlayerId, mockDestination);

            expect(result).toBe(false);
        });
    });

    describe('validateAndCalculateMovementPath', () => {
        it('should validate and calculate a valid movement path', () => {
            const path = [mockPosition, { row: 1, col: 2 }, mockDestination];
            const possibleMoves = [mockDestination, { row: 1, col: 2 }];

            sessionOrchestrator.getSession.mockReturnValue(mockSession);
            playerManager.getPlayer.mockReturnValue(mockPlayer);
            movementCalculator.calculatePossibleMoves.mockReturnValue(possibleMoves);
            movementCalculator.findPath.mockReturnValue({ path, cost: 2 });

            const result = service.validateAndCalculateMovementPath(mockChannelId, mockPlayerId, mockDestination);

            expect(result.valid).toBe(true);
            expect(result.path).toBe(path);
            expect(result.cost).toBe(2);
            expect(result.newMovementPoints).toBe(1); // 3 initial points - 2 cost
        });

        it('should return invalid when session does not exist', () => {
            sessionOrchestrator.getSession.mockReturnValue(null);

            const result = service.validateAndCalculateMovementPath(mockChannelId, mockPlayerId, mockDestination);

            expect(result.valid).toBe(false);
            expect(result.path).toBeUndefined();
        });

        it('should return invalid when player does not exist', () => {
            sessionOrchestrator.getSession.mockReturnValue(mockSession);
            playerManager.getPlayer.mockReturnValue(null);

            const result = service.validateAndCalculateMovementPath(mockChannelId, mockPlayerId, mockDestination);

            expect(result.valid).toBe(false);
            expect(result.path).toBeUndefined();
        });

        it('should return invalid when destination is not in possible moves', () => {
            const possibleMoves = [{ row: 1, col: 2 }]; // Not including mockDestination

            sessionOrchestrator.getSession.mockReturnValue(mockSession);
            playerManager.getPlayer.mockReturnValue(mockPlayer);
            movementCalculator.calculatePossibleMoves.mockReturnValue(possibleMoves);

            const result = service.validateAndCalculateMovementPath(mockChannelId, mockPlayerId, mockDestination);

            expect(result.valid).toBe(false);
            expect(result.path).toBeUndefined();
        });

        it('should return invalid when no path is found', () => {
            const possibleMoves = [mockDestination];

            sessionOrchestrator.getSession.mockReturnValue(mockSession);
            playerManager.getPlayer.mockReturnValue(mockPlayer);
            movementCalculator.calculatePossibleMoves.mockReturnValue(possibleMoves);
            movementCalculator.findPath.mockReturnValue({ path: [], cost: 0 });

            const result = service.validateAndCalculateMovementPath(mockChannelId, mockPlayerId, mockDestination);

            expect(result.valid).toBe(false);
            expect(result.path).toBeUndefined();
        });

        it('should return invalid when movement cost exceeds available points', () => {
            const path = [mockPosition, { row: 1, col: 2 }, mockDestination];
            const possibleMoves = [mockDestination];

            sessionOrchestrator.getSession.mockReturnValue(mockSession);
            playerManager.getPlayer.mockReturnValue(mockPlayer);
            movementCalculator.calculatePossibleMoves.mockReturnValue(possibleMoves);
            movementCalculator.findPath.mockReturnValue({ path, cost: 5 }); // Cost exceeds player's 3 movement points

            const result = service.validateAndCalculateMovementPath(mockChannelId, mockPlayerId, mockDestination);

            expect(result.valid).toBe(false);
            expect(result.path).toBeUndefined();
        });
    });

    describe('updateMovementPoints', () => {
        it('should delegate to player manager', () => {
            const newPoints = 1;
            playerManager.updateMovementPoints.mockReturnValue(true);

            const result = service.updateMovementPoints(mockChannelId, mockPlayerId, newPoints);

            expect(result).toBe(true);
            expect(playerManager.updateMovementPoints).toHaveBeenCalledWith(mockChannelId, mockPlayerId, newPoints);
        });

        it('should return false when player manager update fails', () => {
            const newPoints = 1;
            playerManager.updateMovementPoints.mockReturnValue(false);

            const result = service.updateMovementPoints(mockChannelId, mockPlayerId, newPoints);

            expect(result).toBe(false);
        });
    });

    describe('calculatePossibleMoves', () => {
        it('should calculate possible moves for a player', () => {
            const possibleMoves = [mockDestination];
            movementCalculator.calculatePossibleMoves.mockReturnValue(possibleMoves);

            const result = service.calculatePossibleMoves(mockSession, mockPlayerId);

            expect(result).toBe(possibleMoves);
            expect(movementCalculator.calculatePossibleMoves).toHaveBeenCalledWith(
                mockSession.worldMap.terrain,
                mockSession.worldMap.objects,
                mockPlayer.position,
                expect.objectContaining({
                    maxPoints: mockPlayer.attributes[Attribute.Speed],
                    avoidPlayers: [], // No other players in mock session
                }),
            );
        });

        it('should return empty array when player is not found in session', () => {
            const sessionWithoutPlayer = {
                ...mockSession,
                participants: [],
            };

            const result = service.calculatePossibleMoves(sessionWithoutPlayer, mockPlayerId);

            expect(result).toEqual([]);
            expect(movementCalculator.calculatePossibleMoves).not.toHaveBeenCalled();
        });

        it('should filter out abandoned players when determining obstacles', () => {
            const abandonedPlayer: SessionParticipant = {
                ...mockPlayer,
                id: 'abandoned-player',
                hasAbandoned: true,
                position: { row: 3, col: 3 },
            };

            const activePlayer: SessionParticipant = {
                ...mockPlayer,
                id: 'active-player',
                position: { row: 4, col: 4 },
            };

            const sessionWithMultiplePlayers = {
                ...mockSession,
                participants: [mockPlayer, abandonedPlayer, activePlayer],
            };

            const possibleMoves = [mockDestination];
            movementCalculator.calculatePossibleMoves.mockReturnValue(possibleMoves);

            const result = service.calculatePossibleMoves(sessionWithMultiplePlayers, mockPlayerId);

            expect(result).toBe(possibleMoves);

            // Expect only the active player to be in the avoided list, not the abandoned one
            const expectedAvoidPlayers = [activePlayer];
            expect(movementCalculator.calculatePossibleMoves).toHaveBeenCalledWith(
                expect.anything(),
                expect.anything(),
                expect.anything(),
                expect.objectContaining({
                    avoidPlayers: expectedAvoidPlayers,
                }),
            );
        });
    });
});
