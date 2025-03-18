import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { TerrainTile, WorldObject } from '@app/modules/live-session/models/world-map.model';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { MovementCalculationService } from './movement-calculation.service';
import { PathFinderService } from './path-finder.service';

// les service  sont maintenant dans deux fichiers differents !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!

// Mock logger for cleaner testing
const createLoggerMock = () => ({
    debug: jest.fn(),
    log: jest.fn(),
    warn: jest.fn(),
    error: jest.fn(),
    verbose: jest.fn(),
});

describe('MovementCalculationService', () => {
    let service: MovementCalculationService;
    let pathFinder: jest.Mocked<PathFinderService>;
    let loggerMock: Record<string, jest.Mock>;

    // Test constants
    const MAX_MOVEMENT_POINTS = 5;
    const TEST_TERRAIN: TerrainTile[][] = [
        [
            { type: TileType.Grass, position: { row: 0, col: 0 } },
            { type: TileType.Ice, position: { row: 0, col: 1 } },
            { type: TileType.Wall, position: { row: 0, col: 2 } },
        ],
        [
            { type: TileType.Water, position: { row: 1, col: 0 } },
            { type: TileType.Door, position: { row: 1, col: 1 } },
            { type: TileType.Grass, position: { row: 1, col: 2 } },
        ],
        [
            { type: TileType.Wall, position: { row: 2, col: 0 } },
            { type: TileType.Grass, position: { row: 2, col: 1 } },
            { type: TileType.Ice, position: { row: 2, col: 2 } },
        ],
    ];

    const TEST_OBJECTS: WorldObject[] = [
        { type: ItemType.Gate, position: { row: 1, col: 1 } },
        { type: ItemType.Trap, position: { row: 0, col: 1 } },
    ];

    const TEST_PLAYERS: SessionParticipant[] = [
        {
            id: 'player1',
            name: 'Player 1',
            position: { row: 0, col: 0 },
            spawnPoint: { row: 0, col: 0 },
            hasAbandoned: false,
            attributeModifier: 'attack',
            attributes: {},
            maxAttributes: {},
            combatsWon: 0,
            actionsPerRound: 1,
        } as SessionParticipant,
        {
            id: 'player2',
            name: 'Player 2',
            position: { row: 1, col: 1 },
            spawnPoint: { row: 1, col: 1 },
            hasAbandoned: false,
            attributeModifier: 'defense',
            attributes: {},
            maxAttributes: {},
            combatsWon: 0,
            actionsPerRound: 1,
        } as SessionParticipant,
    ];

    beforeEach(async () => {
        const pathFinderMock = {
            findShortestPath: jest.fn(),
            calculateMovementCost: jest.fn(),
        };

        loggerMock = createLoggerMock();

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                MovementCalculationService,
                { provide: PathFinderService, useValue: pathFinderMock },
                { provide: Logger, useValue: loggerMock },
            ],
        }).compile();

        service = module.get<MovementCalculationService>(MovementCalculationService);
        pathFinder = module.get(PathFinderService);

        // Reset mock calls
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('calculatePossibleMoves', () => {
        it('should return empty array when movement points are 0', () => {
            const currentPosition = { row: 0, col: 0 };
            const result = service.calculatePossibleMoves(TEST_TERRAIN, [], currentPosition, 0);

            expect(result).toEqual([]);
            expect(loggerMock.debug).not.toHaveBeenCalled();
        });

        it('should calculate reachable positions with movement points', () => {
            const currentPosition = { row: 0, col: 0 };
            const result = service.calculatePossibleMoves(TEST_TERRAIN, [], currentPosition, 2);

            expect(result.length).toBeGreaterThan(0);
            // Current position is not included in the reachable positions based on the implementation
            expect(result).toContainEqual({ row: 0, col: 1 }); // Adjacent tile
        });

        it('should handle blocking objects', () => {
            const currentPosition = { row: 0, col: 0 };
            const result = service.calculatePossibleMoves(TEST_TERRAIN, TEST_OBJECTS, currentPosition, 2);

            expect(result).not.toContainEqual({ row: 0, col: 1 }); // Trap position
            expect(result).not.toContainEqual({ row: 1, col: 1 }); // Gate position
        });

        it('should handle ice tiles as special movement cost', () => {
            const currentPosition = { row: 0, col: 1 }; // Starting on ice
            const customTerrain = [
                [
                    { type: TileType.Ice, position: { row: 0, col: 0 } },
                    { type: TileType.Ice, position: { row: 0, col: 1 } },
                    { type: TileType.Ice, position: { row: 0, col: 2 } },
                ],
                [
                    { type: TileType.Grass, position: { row: 1, col: 0 } },
                    { type: TileType.Grass, position: { row: 1, col: 1 } },
                    { type: TileType.Grass, position: { row: 1, col: 2 } },
                ],
            ];

            const result = service.calculatePossibleMoves(customTerrain, [], currentPosition, 2);

            // Should reach farther due to ice tiles having 0 cost
            expect(result).toContainEqual({ row: 0, col: 0 });
            expect(result).toContainEqual({ row: 0, col: 2 });
        });

        it('should handle water tiles as higher movement cost', () => {
            const currentPosition = { row: 0, col: 0 };
            const customTerrain = [
                [
                    { type: TileType.Grass, position: { row: 0, col: 0 } },
                    { type: TileType.Grass, position: { row: 0, col: 1 } },
                    { type: TileType.Grass, position: { row: 0, col: 2 } },
                ],
                [
                    { type: TileType.Water, position: { row: 1, col: 0 } },
                    { type: TileType.Water, position: { row: 1, col: 1 } },
                    { type: TileType.Water, position: { row: 1, col: 2 } },
                ],
            ];

            // With only 1 movement point, water tiles shouldn't be reachable
            const result = service.calculatePossibleMoves(customTerrain, [], currentPosition, 1);

            expect(result).toContainEqual({ row: 0, col: 1 });
            expect(result).not.toContainEqual({ row: 1, col: 0 }); // Water tile costs 2
        });

        it('should handle wall tiles as impassable', () => {
            const currentPosition = { row: 0, col: 0 };
            const result = service.calculatePossibleMoves(TEST_TERRAIN, [], currentPosition, MAX_MOVEMENT_POINTS);

            expect(result).not.toContainEqual({ row: 0, col: 2 }); // Wall tile
            expect(result).not.toContainEqual({ row: 2, col: 0 }); // Wall tile
        });

        it('should handle out of bounds positions', () => {
            const currentPosition = { row: 2, col: 2 };
            const result = service.calculatePossibleMoves(TEST_TERRAIN, [], currentPosition, MAX_MOVEMENT_POINTS);

            expect(result).not.toContainEqual({ row: -1, col: 0 });
            expect(result).not.toContainEqual({ row: 3, col: 0 });
            expect(result).not.toContainEqual({ row: 0, col: -1 });
            expect(result).not.toContainEqual({ row: 0, col: 3 });
        });
    });

    describe('findShortestPath', () => {
        it('should delegate to pathFinder service', () => {
            const start: GridCoordinate = { row: 0, col: 0 };
            const destination: GridCoordinate = { row: 1, col: 1 };
            const expectedPath = [start, destination];

            pathFinder.findShortestPath.mockReturnValue(expectedPath);

            const result = service.findShortestPath(TEST_TERRAIN, TEST_OBJECTS, start, destination);

            expect(result).toBe(expectedPath);
            expect(pathFinder.findShortestPath).toHaveBeenCalledWith(TEST_TERRAIN, TEST_OBJECTS, start, destination);
        });

        it('should handle path with obstacles', () => {
            const start: GridCoordinate = { row: 0, col: 0 };
            const destination: GridCoordinate = { row: 2, col: 2 };
            const objects = [
                { type: ItemType.Trap, position: { row: 1, col: 1 } },
                { type: ItemType.Gate, position: { row: 0, col: 1 } },
            ];
            const expectedPath = [start, { row: 1, col: 0 }, { row: 2, col: 1 }, destination];

            pathFinder.findShortestPath.mockReturnValue(expectedPath);

            const result = service.findShortestPath(TEST_TERRAIN, objects, start, destination);
            expect(result).toEqual(expectedPath);
        });

        it('should handle unreachable destination', () => {
            const start: GridCoordinate = { row: 0, col: 0 };
            const destination: GridCoordinate = { row: 1, col: 1 };

            pathFinder.findShortestPath.mockReturnValue(null);

            const result = service.findShortestPath(TEST_TERRAIN, TEST_OBJECTS, start, destination);
            expect(result).toBeNull();
        });
    });

    describe('calculateMovementCost', () => {
        it('should delegate to pathFinder service', () => {
            const position: GridCoordinate = { row: 0, col: 0 };
            const expectedCost = 2;

            pathFinder.calculateMovementCost.mockReturnValue(expectedCost);

            const result = service.calculateMovementCost(position, TEST_TERRAIN);

            expect(result).toBe(expectedCost);
            expect(pathFinder.calculateMovementCost).toHaveBeenCalledWith(position, TEST_TERRAIN);
        });

        it('should handle different terrain types for movement cost', () => {
            const position: GridCoordinate = { row: 0, col: 1 }; // Ice tile position
            const expectedCost = 1;

            pathFinder.calculateMovementCost.mockReturnValue(expectedCost);

            const result = service.calculateMovementCost(position, TEST_TERRAIN);
            expect(result).toBe(expectedCost);
        });

        it('should handle wall tiles', () => {
            const position: GridCoordinate = { row: 0, col: 2 }; // Wall tile position
            const expectedCost = Infinity;

            pathFinder.calculateMovementCost.mockReturnValue(expectedCost);

            const result = service.calculateMovementCost(position, TEST_TERRAIN);
            expect(result).toBe(expectedCost);
        });
    });

    describe('findValidRespawnPosition', () => {
        it('should return original spawn point if not occupied', () => {
            const spawnPoint = { row: 0, col: 0 };
            const otherPlayers = [{ ...TEST_PLAYERS[1] }];

            const result = service.findValidRespawnPosition(spawnPoint, otherPlayers);

            expect(result).toEqual(spawnPoint);
        });

        it('should find alternative position if spawn point is occupied', () => {
            const spawnPoint = { row: 0, col: 0 };
            const occupyingPlayer = {
                ...TEST_PLAYERS[1],
                position: { row: 0, col: 0 },
            };
            const otherPlayers = [occupyingPlayer];

            const result = service.findValidRespawnPosition(spawnPoint, otherPlayers);

            expect(result).not.toEqual(spawnPoint);
            expect(result.row).toBeGreaterThanOrEqual(0);
            expect(result.col).toBeGreaterThanOrEqual(0);
        });

        it('should use fallback position if all surrounding positions are occupied', () => {
            const spawnPoint = { row: 1, col: 1 };
            // Create players at all surrounding positions
            const surroundingPlayers = [
                { ...TEST_PLAYERS[0], position: { row: 0, col: 0 } },
                { ...TEST_PLAYERS[0], position: { row: 0, col: 1 } },
                { ...TEST_PLAYERS[0], position: { row: 0, col: 2 } },
                { ...TEST_PLAYERS[0], position: { row: 1, col: 0 } },
                { ...TEST_PLAYERS[0], position: { row: 1, col: 1 } }, // The spawn point itself
                { ...TEST_PLAYERS[0], position: { row: 1, col: 2 } },
                { ...TEST_PLAYERS[0], position: { row: 2, col: 0 } },
                { ...TEST_PLAYERS[0], position: { row: 2, col: 1 } },
                { ...TEST_PLAYERS[0], position: { row: 2, col: 2 } },
            ];

            const result = service.findValidRespawnPosition(spawnPoint, surroundingPlayers);

            // Should be the fallback position (spawn point + 2,2)
            expect(result).toEqual({ row: 3, col: 3 });
        });
    });

    describe('isPositionOccupied', () => {
        it('should return true when position is occupied', () => {
            const position = { row: 0, col: 0 };
            const occupyingPlayer = { ...TEST_PLAYERS[0], position };
            const players = [occupyingPlayer];

            const result = service.isPositionOccupied(position, players);

            expect(result).toBe(true);
        });

        it('should return false when position is not occupied', () => {
            const position = { row: 0, col: 0 };
            const playerElsewhere = { ...TEST_PLAYERS[0], position: { row: 1, col: 1 } };
            const players = [playerElsewhere];

            const result = service.isPositionOccupied(position, players);

            expect(result).toBe(false);
        });

        it('should return false when there are no players', () => {
            const position = { row: 0, col: 0 };
            const players: SessionParticipant[] = [];

            const result = service.isPositionOccupied(position, players);

            expect(result).toBe(false);
        });
    });

    describe('isPositionBlocked', () => {
        it('should return true for a wall tile', () => {
            const position = { row: 0, col: 2 }; // Wall tile position
            const tile = TEST_TERRAIN[0][2];

            const result = service.isPositionBlocked(position, tile, {
                terrain: TEST_TERRAIN,
                objects: [],
                objectMap: new Map(),
                movementPoints: MAX_MOVEMENT_POINTS,
                visitedPositions: new Set(),
                costToReach: new Map(),
                reachablePositions: [],
            });

            expect(result).toBe(true);
        });

        it('should return true for a position with a blocking object', () => {
            const position = { row: 0, col: 1 }; // Position with trap
            const tile = TEST_TERRAIN[0][1];
            const objectMap = new Map();
            objectMap.set('0,1', TEST_OBJECTS[1]); // Trap object

            const result = service.isPositionBlocked(position, tile, {
                terrain: TEST_TERRAIN,
                objects: TEST_OBJECTS,
                objectMap,
                movementPoints: MAX_MOVEMENT_POINTS,
                visitedPositions: new Set(),
                costToReach: new Map(),
                reachablePositions: [],
            });

            expect(result).toBe(true);
        });

        it('should return false for a valid non-blocked position', () => {
            const position = { row: 1, col: 2 }; // Empty grass tile
            const tile = TEST_TERRAIN[1][2];

            const result = service.isPositionBlocked(position, tile, {
                terrain: TEST_TERRAIN,
                objects: TEST_OBJECTS,
                objectMap: new Map(),
                movementPoints: MAX_MOVEMENT_POINTS,
                visitedPositions: new Set(),
                costToReach: new Map(),
                reachablePositions: [],
            });

            expect(result).toBe(false);
        });
    });

    describe('isOutOfBounds', () => {
        it('should return true for negative coordinates', () => {
            const position = { row: -1, col: 0 };
            const result = service.isOutOfBounds(position, TEST_TERRAIN);

            expect(result).toBe(true);
        });

        it('should return true for coordinates beyond terrain size', () => {
            const position = { row: 0, col: 3 }; // Out of bounds (col)
            const result = service.isOutOfBounds(position, TEST_TERRAIN);

            expect(result).toBe(true);

            const position2 = { row: 3, col: 0 }; // Out of bounds (row)
            const result2 = service.isOutOfBounds(position2, TEST_TERRAIN);

            expect(result2).toBe(true);
        });

        it('should return false for valid coordinates', () => {
            const position = { row: 1, col: 1 };
            const result = service.isOutOfBounds(position, TEST_TERRAIN);

            expect(result).toBe(false);
        });
    });

    describe('private methods', () => {
        describe('isPositionBlocked', () => {
            it('should return true for positions with blocking objects', () => {
                const position = { row: 0, col: 1 }; // Has a trap
                const tile = TEST_TERRAIN[0][1];
                const context = {
                    terrain: TEST_TERRAIN,
                    objects: TEST_OBJECTS,
                    objectMap: new Map([
                        ['0,1', TEST_OBJECTS[1]], // The trap
                    ]),
                    movementPoints: 5,
                    visitedPositions: new Set(),
                    costToReach: new Map(),
                    reachablePositions: [],
                };

                // Access the private method using function call with binding
                const isPositionBlocked = (service as unknown).isPositionBlocked.bind(service);
                const result = isPositionBlocked(position, tile, context);

                expect(result).toBe(true);
            });

            it('should return true for doors with gate objects', () => {
                const position = { row: 1, col: 1 }; // Door with gate
                const tile = TEST_TERRAIN[1][1]; // Door tile
                const context = {
                    terrain: TEST_TERRAIN,
                    objects: TEST_OBJECTS,
                    objectMap: new Map(),
                    movementPoints: 5,
                    visitedPositions: new Set(),
                    costToReach: new Map(),
                    reachablePositions: [],
                };

                // Access the private method using function call with binding
                const isPositionBlocked = (service as unknown).isPositionBlocked.bind(service);
                const result = isPositionBlocked(position, tile, context);

                expect(result).toBe(true);
            });

            it('should return false for non-blocked positions', () => {
                const position = { row: 0, col: 0 }; // Open grass
                const tile = TEST_TERRAIN[0][0];
                const context = {
                    terrain: TEST_TERRAIN,
                    objects: TEST_OBJECTS,
                    objectMap: new Map(),
                    movementPoints: 5,
                    visitedPositions: new Set(),
                    costToReach: new Map(),
                    reachablePositions: [],
                };

                // Access the private method using function call with binding
                const isPositionBlocked = (service as unknown).isPositionBlocked.bind(service);
                const result = isPositionBlocked(position, tile, context);

                expect(result).toBe(false);
            });
        });

        describe('isOutOfBounds', () => {
            it('should return true for row less than 0', () => {
                const position = { row: -1, col: 0 };

                // Access the private method using function call with binding
                const isOutOfBounds = (service as unknown).isOutOfBounds.bind(service);
                const result = isOutOfBounds(position, TEST_TERRAIN);

                expect(result).toBe(true);
            });

            it('should return true for row greater than terrain height', () => {
                const position = { row: 3, col: 0 }; // TEST_TERRAIN has 3 rows (0-2)

                // Access the private method using function call with binding
                const isOutOfBounds = (service as unknown).isOutOfBounds.bind(service);
                const result = isOutOfBounds(position, TEST_TERRAIN);

                expect(result).toBe(true);
            });

            it('should return true for column less than 0', () => {
                const position = { row: 0, col: -1 };

                // Access the private method using function call with binding
                const isOutOfBounds = (service as unknown).isOutOfBounds.bind(service);
                const result = isOutOfBounds(position, TEST_TERRAIN);

                expect(result).toBe(true);
            });

            it('should return true for column greater than terrain width', () => {
                const position = { row: 0, col: 3 }; // TEST_TERRAIN has 3 columns (0-2)

                // Access the private method using function call with binding
                const isOutOfBounds = (service as unknown).isOutOfBounds.bind(service);
                const result = isOutOfBounds(position, TEST_TERRAIN);

                expect(result).toBe(true);
            });

            it('should return false for position within bounds', () => {
                const position = { row: 1, col: 1 };

                // Access the private method using function call with binding
                const isOutOfBounds = (service as unknown).isOutOfBounds.bind(service);
                const result = isOutOfBounds(position, TEST_TERRAIN);

                expect(result).toBe(false);
            });
        });

        describe('getTileCost', () => {
            it('should return correct cost for different tile types', () => {
                // Access the private method using function call with binding
                const getTileCost = (service as unknown).getTileCost.bind(service);

                // Test different tile types
                expect(getTileCost({ type: TileType.Ice })).toBe(0);
                expect(getTileCost({ type: TileType.Grass })).toBe(1);
                expect(getTileCost({ type: TileType.Door })).toBe(1);
                expect(getTileCost({ type: TileType.Water })).toBe(2);
                expect(getTileCost({ type: TileType.Wall })).toBe(-1);
            });
        });
    });
});
