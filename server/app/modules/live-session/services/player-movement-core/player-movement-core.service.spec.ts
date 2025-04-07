/* eslint-disable max-lines */
/* eslint-disable @typescript-eslint/no-magic-numbers */
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { LiveSession } from '@app/modules/live-session/models/session.model';
import { TerrainTile } from '@app/modules/live-session/models/world-map.model';
import { LiveSessionOrchestrator } from '@app/modules/live-session/services/live-session-orchestrator/live-session-orchestrator.service';
import { MovementCalculatorService } from '@app/modules/live-session/services/movement-calculator/movement-calculator.service';
import { PathAnalyzerService } from '@app/modules/live-session/services/path-analyzer/path-analyzer.service';
import { PlayerManager } from '@app/modules/live-session/services/player-manager/player-manager.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { TileType } from '@common/enums/tile.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { PlayerMovementCoreService } from './player-movement-core.service';

describe('PlayerMovementCoreService', () => {
    let service: PlayerMovementCoreService;
    let orchestratorMock: jest.Mocked<LiveSessionOrchestrator>;
    let playerManagerMock: jest.Mocked<PlayerManager>;
    let movementCalculatorMock: jest.Mocked<MovementCalculatorService>;
    let pathAnalyzerMock: jest.Mocked<PathAnalyzerService>;

    // Mock data
    const mockChannelId = 'test-channel-id';
    const mockPlayerId = 'player-1';
    const mockHostId = 'host-id';

    // Mock positions
    const mockPosition: GridCoordinate = { row: 5, col: 5 };
    const mockDestination: GridCoordinate = { row: 6, col: 7 };
    const mockPath: GridCoordinate[] = [
        { row: 5, col: 5 },
        { row: 5, col: 6 },
        { row: 6, col: 7 },
    ];

    // Attribute values
    const MOVEMENT_POINTS = 5;

    // Create a mock player
    const createMockPlayer = (id: string, hasAbandoned = false): SessionParticipant => ({
        id,
        name: `Player ${id}`,
        avatar: Avatar.BlueWarrior,
        spawnPoint: { ...mockPosition },
        position: { ...mockPosition },
        attributeModifier: Attribute.Attack,
        attributes: {
            [Attribute.Attack]: 10,
            [Attribute.Defense]: 10,
            [Attribute.Health]: 100,
            [Attribute.Speed]: MOVEMENT_POINTS,
        },
        maxAttributes: {
            [Attribute.Attack]: 20,
            [Attribute.Defense]: 20,
            [Attribute.Health]: 150,
            [Attribute.Speed]: 10,
        },
        combatsWon: 0,
        hasAbandoned,
        actionsPerRound: 2,
    });

    // Create mock terrain tiles
    const createMockTerrain = (): TerrainTile[][] => {
        // Create a 10x10 grid of grass tiles
        const terrain: TerrainTile[][] = [];
        // eslint-disable-next-line @typescript-eslint/no-magic-numbers
        for (let row = 0; row < 10; row++) {
            terrain[row] = [];
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            for (let col = 0; col < 10; col++) {
                terrain[row][col] = {
                    position: { row, col },
                    type: TileType.Grass,
                };
            }
        }
        return terrain;
    };

    // Create a mock session
    const createMockSession = (): LiveSession => ({
        channelId: mockChannelId,
        roomId: mockChannelId,
        hostId: mockHostId,
        config: {
            size: GameSize.Medium,
            numberOfPlayers: 2,
        },
        state: {
            currentTurnPlayerId: mockPlayerId,
            nextPlayerId: null,
            turnTimeRemaining: 30,
            activeParticipantCount: 2,
            debugModeEnabled: false,
        },
        participants: [createMockPlayer(mockPlayerId), createMockPlayer(mockHostId)],
        worldMap: {
            size: GameSize.Medium,
            terrain: createMockTerrain(),
            objects: [],
        },
    });

    beforeEach(async () => {
        // Create mocks for dependencies
        orchestratorMock = {
            getSession: jest.fn(),
            updateSession: jest.fn(),
        } as unknown as jest.Mocked<LiveSessionOrchestrator>;

        playerManagerMock = {
            updatePosition: jest.fn(),
            updateMovementPoints: jest.fn(),
            getPlayer: jest.fn(),
        } as unknown as jest.Mocked<PlayerManager>;

        movementCalculatorMock = {
            findPath: jest.fn(),
            calculatePossibleMoves: jest.fn(),
        } as unknown as jest.Mocked<MovementCalculatorService>;

        pathAnalyzerMock = {
            isValidTeleportDestination: jest.fn(),
            isValidDestination: jest.fn(),
            isPathValid: jest.fn(),
        } as unknown as jest.Mocked<PathAnalyzerService>;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                PlayerMovementCoreService,
                { provide: LiveSessionOrchestrator, useValue: orchestratorMock },
                { provide: PlayerManager, useValue: playerManagerMock },
                { provide: MovementCalculatorService, useValue: movementCalculatorMock },
                { provide: PathAnalyzerService, useValue: pathAnalyzerMock },
            ],
        }).compile();

        service = module.get<PlayerMovementCoreService>(PlayerMovementCoreService);

        // Mock logger to avoid console output during tests
        jest.spyOn(Logger.prototype, 'log').mockImplementation(jest.fn());
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('calculatePossibleMovesForPlayer', () => {
        it('should return empty array if session not found', () => {
            // Setup
            orchestratorMock.getSession.mockReturnValue(null);

            // Execute
            const result = service.calculatePossibleMovesForPlayer(mockChannelId, mockPlayerId);

            // Verify
            expect(result).toEqual([]);
            expect(orchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
        });

        it('should calculate possible moves for a player', () => {
            // Setup
            const mockSession = createMockSession();
            orchestratorMock.getSession.mockReturnValue(mockSession);

            const expectedMoves: GridCoordinate[] = [
                { row: 4, col: 5 },
                { row: 5, col: 6 },
                { row: 6, col: 5 },
            ];
            movementCalculatorMock.calculatePossibleMoves.mockReturnValue(expectedMoves);

            // Execute
            const result = service.calculatePossibleMovesForPlayer(mockChannelId, mockPlayerId);

            // Verify
            expect(result).toEqual(expectedMoves);
            expect(orchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
            expect(movementCalculatorMock.calculatePossibleMoves).toHaveBeenCalledWith(
                expect.objectContaining({
                    mapContext: expect.any(Object),
                    startPosition: mockPosition,
                    movementOptions: expect.objectContaining({
                        maxPoints: MOVEMENT_POINTS,
                        avoidPlayers: expect.any(Array),
                    }),
                }),
            );
        });
    });

    describe('updatePlayerPosition', () => {
        it('should call playerManager.updatePosition with correct parameters', () => {
            // Setup
            playerManagerMock.updatePosition.mockReturnValue(true);

            // Execute
            const result = service.updatePlayerPosition(mockChannelId, mockPlayerId, mockDestination);

            // Verify
            expect(result).toBe(true);
            expect(playerManagerMock.updatePosition).toHaveBeenCalledWith(mockChannelId, mockPlayerId, mockDestination);
        });

        it('should return false if playerManager.updatePosition returns false', () => {
            // Setup
            playerManagerMock.updatePosition.mockReturnValue(false);

            // Execute
            const result = service.updatePlayerPosition(mockChannelId, mockPlayerId, mockDestination);

            // Verify
            expect(result).toBe(false);
            expect(playerManagerMock.updatePosition).toHaveBeenCalledWith(mockChannelId, mockPlayerId, mockDestination);
        });
    });

    describe('teleportPlayer', () => {
        it('should return false if session not found', () => {
            // Setup
            orchestratorMock.getSession.mockReturnValue(null);

            // Execute
            const result = service.teleportPlayer(mockChannelId, mockPlayerId, mockDestination);

            // Verify
            expect(result).toBe(false);
            expect(orchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
        });

        it('should return false if player not found', () => {
            // Setup
            const mockSession = createMockSession();
            orchestratorMock.getSession.mockReturnValue(mockSession);
            playerManagerMock.getPlayer.mockReturnValue(null);

            // Execute
            const result = service.teleportPlayer(mockChannelId, mockPlayerId, mockDestination);

            // Verify
            expect(result).toBe(false);
            expect(orchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
            expect(playerManagerMock.getPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
        });

        it('should return false if teleport destination is invalid', () => {
            // Setup
            const mockSession = createMockSession();
            const mockPlayer = createMockPlayer(mockPlayerId);
            orchestratorMock.getSession.mockReturnValue(mockSession);
            playerManagerMock.getPlayer.mockReturnValue(mockPlayer);
            pathAnalyzerMock.isValidTeleportDestination.mockReturnValue(false);

            // Execute
            const result = service.teleportPlayer(mockChannelId, mockPlayerId, mockDestination);

            // Verify
            expect(result).toBe(false);
            expect(orchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
            expect(playerManagerMock.getPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(pathAnalyzerMock.isValidTeleportDestination).toHaveBeenCalledWith(
                expect.objectContaining({
                    destination: mockDestination,
                    terrainContext: expect.any(Object),
                    otherPlayers: expect.any(Array),
                }),
            );
        });

        it('should return false if updatePosition fails', () => {
            // Setup
            const mockSession = createMockSession();
            const mockPlayer = createMockPlayer(mockPlayerId);
            orchestratorMock.getSession.mockReturnValue(mockSession);
            playerManagerMock.getPlayer.mockReturnValue(mockPlayer);
            pathAnalyzerMock.isValidTeleportDestination.mockReturnValue(true);
            playerManagerMock.updatePosition.mockReturnValue(false);

            // Execute
            const result = service.teleportPlayer(mockChannelId, mockPlayerId, mockDestination);

            // Verify
            expect(result).toBe(false);
            expect(orchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
            expect(playerManagerMock.getPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(pathAnalyzerMock.isValidTeleportDestination).toHaveBeenCalledWith(expect.any(Object));
            expect(playerManagerMock.updatePosition).toHaveBeenCalledWith(mockChannelId, mockPlayerId, mockDestination);
        });

        it('should return true if teleport is successful', () => {
            // Setup
            const mockSession = createMockSession();
            const mockPlayer = createMockPlayer(mockPlayerId);
            orchestratorMock.getSession.mockReturnValue(mockSession);
            playerManagerMock.getPlayer.mockReturnValue(mockPlayer);
            pathAnalyzerMock.isValidTeleportDestination.mockReturnValue(true);
            playerManagerMock.updatePosition.mockReturnValue(true);

            // Execute
            const result = service.teleportPlayer(mockChannelId, mockPlayerId, mockDestination);

            // Verify
            expect(result).toBe(true);
            expect(orchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
            expect(playerManagerMock.getPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(pathAnalyzerMock.isValidTeleportDestination).toHaveBeenCalledWith(expect.any(Object));
            expect(playerManagerMock.updatePosition).toHaveBeenCalledWith(mockChannelId, mockPlayerId, mockDestination);
        });
    });

    describe('validateAndCalculateMovementPath', () => {
        it('should return invalid result if session not found', () => {
            // Setup
            orchestratorMock.getSession.mockReturnValue(null);

            // Execute
            const result = service.validateAndCalculateMovementPath(mockChannelId, mockPlayerId, mockDestination);

            // Verify
            expect(result).toEqual({ valid: false });
            expect(orchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
        });

        it('should return invalid result if player not found', () => {
            // Setup
            const mockSession = createMockSession();
            orchestratorMock.getSession.mockReturnValue(mockSession);
            playerManagerMock.getPlayer.mockReturnValue(null);

            // Execute
            const result = service.validateAndCalculateMovementPath(mockChannelId, mockPlayerId, mockDestination);

            // Verify
            expect(result).toEqual({ valid: false });
            expect(orchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
            expect(playerManagerMock.getPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
        });

        it('should return invalid result if destination is invalid', () => {
            // Setup
            const mockSession = createMockSession();
            const mockPlayer = createMockPlayer(mockPlayerId);
            const possibleMoves: GridCoordinate[] = [{ row: 5, col: 6 }];

            orchestratorMock.getSession.mockReturnValue(mockSession);
            playerManagerMock.getPlayer.mockReturnValue(mockPlayer);
            movementCalculatorMock.calculatePossibleMoves.mockReturnValue(possibleMoves);
            pathAnalyzerMock.isValidDestination.mockReturnValue(false);

            // Execute
            const result = service.validateAndCalculateMovementPath(mockChannelId, mockPlayerId, mockDestination);

            // Verify
            expect(result).toEqual({ valid: false });
            expect(orchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
            expect(playerManagerMock.getPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(movementCalculatorMock.calculatePossibleMoves).toHaveBeenCalled();
            expect(pathAnalyzerMock.isValidDestination).toHaveBeenCalledWith(
                expect.objectContaining({
                    destination: mockDestination,
                    validDestinations: possibleMoves,
                }),
            );
        });

        it('should return invalid result if path is invalid', () => {
            // Setup
            const mockSession = createMockSession();
            const mockPlayer = createMockPlayer(mockPlayerId);
            const possibleMoves: GridCoordinate[] = [mockDestination];
            const pathResult = { path: mockPath, cost: 3 };

            orchestratorMock.getSession.mockReturnValue(mockSession);
            playerManagerMock.getPlayer.mockReturnValue(mockPlayer);
            movementCalculatorMock.calculatePossibleMoves.mockReturnValue(possibleMoves);
            pathAnalyzerMock.isValidDestination.mockReturnValue(true);
            movementCalculatorMock.findPath.mockReturnValue(pathResult);
            pathAnalyzerMock.isPathValid.mockReturnValue(false);

            // Execute
            const result = service.validateAndCalculateMovementPath(mockChannelId, mockPlayerId, mockDestination);

            // Verify
            expect(result).toEqual({ valid: false });
            expect(orchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
            expect(playerManagerMock.getPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(movementCalculatorMock.calculatePossibleMoves).toHaveBeenCalled();
            expect(pathAnalyzerMock.isValidDestination).toHaveBeenCalled();
            expect(movementCalculatorMock.findPath).toHaveBeenCalledWith(
                expect.objectContaining({
                    start: mockPosition,
                    end: mockDestination,
                }),
            );
            expect(pathAnalyzerMock.isPathValid).toHaveBeenCalledWith(
                expect.objectContaining({
                    path: mockPath,
                    availablePoints: MOVEMENT_POINTS,
                    pathCost: 3,
                }),
            );
        });

        it('should return valid result with path details if path is valid', () => {
            // Setup
            const mockSession = createMockSession();
            const mockPlayer = createMockPlayer(mockPlayerId);
            const possibleMoves: GridCoordinate[] = [mockDestination];
            const pathResult = { path: mockPath, cost: 3 };

            orchestratorMock.getSession.mockReturnValue(mockSession);
            playerManagerMock.getPlayer.mockReturnValue(mockPlayer);
            movementCalculatorMock.calculatePossibleMoves.mockReturnValue(possibleMoves);
            pathAnalyzerMock.isValidDestination.mockReturnValue(true);
            movementCalculatorMock.findPath.mockReturnValue(pathResult);
            pathAnalyzerMock.isPathValid.mockReturnValue(true);

            // Execute
            const result = service.validateAndCalculateMovementPath(mockChannelId, mockPlayerId, mockDestination);

            // Verify
            expect(result).toEqual({
                valid: true,
                path: mockPath,
                cost: 3,
                newMovementPoints: MOVEMENT_POINTS - 3,
            });
            expect(orchestratorMock.getSession).toHaveBeenCalledWith(mockChannelId);
            expect(playerManagerMock.getPlayer).toHaveBeenCalledWith(mockChannelId, mockPlayerId);
            expect(movementCalculatorMock.calculatePossibleMoves).toHaveBeenCalled();
            expect(pathAnalyzerMock.isValidDestination).toHaveBeenCalled();
            expect(movementCalculatorMock.findPath).toHaveBeenCalled();
            expect(pathAnalyzerMock.isPathValid).toHaveBeenCalled();
        });

        it('should return invalid result if path is empty', () => {
            // Setup
            const mockSession = createMockSession();
            const mockPlayer = createMockPlayer(mockPlayerId);
            const possibleMoves: GridCoordinate[] = [mockDestination];
            const pathResult = { path: [], cost: 0 };

            orchestratorMock.getSession.mockReturnValue(mockSession);
            playerManagerMock.getPlayer.mockReturnValue(mockPlayer);
            movementCalculatorMock.calculatePossibleMoves.mockReturnValue(possibleMoves);
            pathAnalyzerMock.isValidDestination.mockReturnValue(true);
            movementCalculatorMock.findPath.mockReturnValue(pathResult);
            pathAnalyzerMock.isPathValid.mockReturnValue(true);

            // Execute
            const result = service.validateAndCalculateMovementPath(mockChannelId, mockPlayerId, mockDestination);

            // Verify
            expect(result).toEqual({ valid: false });
        });
    });

    describe('updateMovementPoints', () => {
        it('should call playerManager.updateMovementPoints with correct parameters', () => {
            // Setup
            playerManagerMock.updateMovementPoints.mockReturnValue(true);
            const newPoints = 3;

            // Execute
            const result = service.updateMovementPoints(mockChannelId, mockPlayerId, newPoints);

            // Verify
            expect(result).toBe(true);
            expect(playerManagerMock.updateMovementPoints).toHaveBeenCalledWith(mockChannelId, mockPlayerId, newPoints);
        });

        it('should return false if playerManager.updateMovementPoints returns false', () => {
            // Setup
            playerManagerMock.updateMovementPoints.mockReturnValue(false);
            const newPoints = 3;

            // Execute
            const result = service.updateMovementPoints(mockChannelId, mockPlayerId, newPoints);

            // Verify
            expect(result).toBe(false);
            expect(playerManagerMock.updateMovementPoints).toHaveBeenCalledWith(mockChannelId, mockPlayerId, newPoints);
        });
    });

    describe('calculatePossibleMoves', () => {
        it('should return empty array if player not found', () => {
            // Setup
            const mockSession = createMockSession();
            mockSession.participants = []; // No players

            // Execute
            const result = service.calculatePossibleMoves(mockSession, mockPlayerId);

            // Verify
            expect(result).toEqual([]);
        });

        it('should calculate possible moves for player', () => {
            // Setup
            const mockSession = createMockSession();
            const expectedMoves: GridCoordinate[] = [
                { row: 4, col: 5 },
                { row: 5, col: 6 },
                { row: 6, col: 5 },
            ];
            movementCalculatorMock.calculatePossibleMoves.mockReturnValue(expectedMoves);

            // Execute
            const result = service.calculatePossibleMoves(mockSession, mockPlayerId);

            // Verify
            expect(result).toEqual(expectedMoves);
            expect(movementCalculatorMock.calculatePossibleMoves).toHaveBeenCalledWith(
                expect.objectContaining({
                    mapContext: expect.any(Object),
                    startPosition: mockPosition,
                    movementOptions: expect.objectContaining({
                        maxPoints: MOVEMENT_POINTS,
                        avoidPlayers: expect.any(Array),
                    }),
                }),
            );
        });
    });

    describe('admin/test', () => {
        it('should perform smoke test of all methods', () => {
            // Setup
            const mockSession = createMockSession();
            const mockPlayer = createMockPlayer(mockPlayerId);
            const possibleMoves: GridCoordinate[] = [mockDestination];
            const pathResult = { path: mockPath, cost: 3 };

            orchestratorMock.getSession.mockReturnValue(mockSession);
            playerManagerMock.getPlayer.mockReturnValue(mockPlayer);
            playerManagerMock.updatePosition.mockReturnValue(true);
            playerManagerMock.updateMovementPoints.mockReturnValue(true);
            movementCalculatorMock.calculatePossibleMoves.mockReturnValue(possibleMoves);
            pathAnalyzerMock.isValidDestination.mockReturnValue(true);
            pathAnalyzerMock.isValidTeleportDestination.mockReturnValue(true);
            movementCalculatorMock.findPath.mockReturnValue(pathResult);
            pathAnalyzerMock.isPathValid.mockReturnValue(true);

            // Test calculatePossibleMovesForPlayer
            const moves = service.calculatePossibleMovesForPlayer(mockChannelId, mockPlayerId);
            expect(moves).toEqual(possibleMoves);

            // Test updatePlayerPosition
            const posResult = service.updatePlayerPosition(mockChannelId, mockPlayerId, mockDestination);
            expect(posResult).toBe(true);

            // Test teleportPlayer
            const teleportResult = service.teleportPlayer(mockChannelId, mockPlayerId, mockDestination);
            expect(teleportResult).toBe(true);

            // Test validateAndCalculateMovementPath
            const pathValidationResult = service.validateAndCalculateMovementPath(mockChannelId, mockPlayerId, mockDestination);
            expect(pathValidationResult.valid).toBe(true);

            // Test updateMovementPoints
            const pointsResult = service.updateMovementPoints(mockChannelId, mockPlayerId, 3);
            expect(pointsResult).toBe(true);

            // Test calculatePossibleMoves
            const sessionMoves = service.calculatePossibleMoves(mockSession, mockPlayerId);
            expect(sessionMoves).toEqual(possibleMoves);
        });
    });
});
