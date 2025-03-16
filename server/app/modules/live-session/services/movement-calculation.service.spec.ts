import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { TerrainTile, WorldObject } from '@app/modules/live-session/models/world-map.model';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { MovementCalculationService } from './movement-calculation.service';
import { PathFinderService } from './path-finder.service';

jest.mock('@nestjs/common', () => ({
    ...jest.requireActual('@nestjs/common'),
    Logger: jest.fn(() => ({
        debug: jest.fn(),
        log: jest.fn(),
        warn: jest.fn(),
    })),
}));

// Add overrideLogger mock
(Logger as jest.MockedClass<typeof Logger>).overrideLogger = jest.fn();

describe('MovementCalculationService', () => {
    let service: MovementCalculationService;
    let pathFinder: jest.Mocked<PathFinderService>;
    let logger: jest.Mocked<Logger>;

    const mockTerrain: TerrainTile[][] = [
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

    const mockObjects: WorldObject[] = [
        { type: ItemType.Gate, position: { row: 1, col: 1 } },
        { type: ItemType.Trap, position: { row: 0, col: 1 } },
    ];

    const mockPlayers: SessionParticipant[] = [
        {
            id: 'player1',
            position: { row: 0, col: 0 },
            spawnPoint: { row: 0, col: 0 },
            hasAbandoned: false,
        } as SessionParticipant,
        {
            id: 'player2',
            position: { row: 1, col: 1 },
            spawnPoint: { row: 1, col: 1 },
            hasAbandoned: false,
        } as SessionParticipant,
    ];

    beforeEach(async () => {
        const pathFinderMock = {
            findShortestPath: jest.fn(),
            calculateMovementCost: jest.fn(),
        };

        const loggerMock = {
            debug: jest.fn(),
            log: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                MovementCalculationService,
                { provide: PathFinderService, useValue: pathFinderMock },
                {
                    provide: 'logger',
                    useFactory: () => loggerMock,
                },
            ],
        }).compile();

        service = module.get<MovementCalculationService>(MovementCalculationService);
        pathFinder = module.get(PathFinderService);
        logger = module.get('logger');

        // Reset logger mock calls
        logger.debug.mockClear();
        logger.log.mockClear();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('calculatePossibleMoves', () => {
        it('should return only current position when movement points are 0', () => {
            const currentPosition = { row: 0, col: 0 };
            const result = service.calculatePossibleMoves(mockTerrain, [], currentPosition, 0);
            expect(result).toEqual([currentPosition]);
            expect(logger.debug).toHaveBeenCalledWith('No movement points remaining, returning current position');
        });

        it('should calculate reachable positions with movement points', () => {
            const currentPosition = { row: 0, col: 0 };
            const result = service.calculatePossibleMoves(mockTerrain, [], currentPosition, 2);
            expect(result.length).toBeGreaterThan(1);
            expect(result).toContainEqual(currentPosition);
        });

        it('should handle blocking objects', () => {
            const currentPosition = { row: 0, col: 0 };
            const result = service.calculatePossibleMoves(mockTerrain, mockObjects, currentPosition, 2);
            expect(result).not.toContainEqual({ row: 0, col: 1 }); // Trap position
            expect(result).not.toContainEqual({ row: 1, col: 1 }); // Gate position
        });

        it('should handle different terrain types', () => {
            const currentPosition = { row: 0, col: 0 };
            const terrainWithDifferentTypes = [
                [
                    { type: TileType.Grass, position: { row: 0, col: 0 } },
                    { type: TileType.Ice, position: { row: 0, col: 1 } },
                ],
                [
                    { type: TileType.Water, position: { row: 1, col: 0 } },
                    { type: TileType.Wall, position: { row: 1, col: 1 } },
                ],
            ];
            const result = service.calculatePossibleMoves(terrainWithDifferentTypes, [], currentPosition, 3);
            expect(result).toContainEqual({ row: 0, col: 0 }); // Current position
            expect(result).toContainEqual({ row: 0, col: 1 }); // Ice tile
            expect(result).not.toContainEqual({ row: 1, col: 1 }); // Wall tile
        });

        it('should handle out of bounds positions', () => {
            const currentPosition = { row: 2, col: 2 };
            const result = service.calculatePossibleMoves(mockTerrain, [], currentPosition, 5);
            expect(result).not.toContainEqual({ row: -1, col: 0 });
            expect(result).not.toContainEqual({ row: 3, col: 0 });
            expect(result).not.toContainEqual({ row: 0, col: -1 });
            expect(result).not.toContainEqual({ row: 0, col: 3 });
        });

        it('should handle zero movement points with obstacles', () => {
            const currentPosition = { row: 0, col: 0 };
            const objects = [{ type: ItemType.Trap, position: currentPosition }];
            const result = service.calculatePossibleMoves(mockTerrain, objects, currentPosition, 0);
            expect(result).toEqual([currentPosition]);
        });
    });

    describe('findShortestPath', () => {
        it('should delegate to pathFinder service', () => {
            const start: GridCoordinate = { row: 0, col: 0 };
            const destination: GridCoordinate = { row: 1, col: 1 };
            const expectedPath = [start, destination];

            pathFinder.findShortestPath.mockReturnValue(expectedPath);

            const result = service.findShortestPath(mockTerrain, mockObjects, start, destination);

            expect(result).toBe(expectedPath);
            expect(pathFinder.findShortestPath).toHaveBeenCalledWith(mockTerrain, mockObjects, start, destination);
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

            const result = service.findShortestPath(mockTerrain, objects, start, destination);
            expect(result).toEqual(expectedPath);
        });

        it('should handle unreachable destination', () => {
            const start: GridCoordinate = { row: 0, col: 0 };
            const destination: GridCoordinate = { row: 1, col: 1 };
            pathFinder.findShortestPath.mockReturnValue(null);

            const result = service.findShortestPath(mockTerrain, mockObjects, start, destination);
            expect(result).toBeNull();
        });
    });

    describe('calculateMovementCost', () => {
        it('should delegate to pathFinder service', () => {
            const position: GridCoordinate = { row: 0, col: 0 };
            const expectedCost = 2;

            pathFinder.calculateMovementCost.mockReturnValue(expectedCost);

            const result = service.calculateMovementCost(position, mockTerrain);

            expect(result).toBe(expectedCost);
            expect(pathFinder.calculateMovementCost).toHaveBeenCalledWith(position, mockTerrain);
        });

        it('should handle different terrain types for movement cost', () => {
            const position: GridCoordinate = { row: 0, col: 1 }; // Ice tile position
            const expectedCost = 1;
            pathFinder.calculateMovementCost.mockReturnValue(expectedCost);

            const result = service.calculateMovementCost(position, mockTerrain);
            expect(result).toBe(expectedCost);
        });

        it('should handle wall tiles', () => {
            const position: GridCoordinate = { row: 0, col: 2 }; // Wall tile position
            const expectedCost = Infinity;
            pathFinder.calculateMovementCost.mockReturnValue(expectedCost);

            const result = service.calculateMovementCost(position, mockTerrain);
            expect(result).toBe(expectedCost);
        });
    });

    describe('findValidRespawnPosition', () => {
        it('should return original spawn point if not occupied', () => {
            const spawnPoint = { row: 2, col: 2 };
            const result = service.findValidRespawnPosition(spawnPoint, mockPlayers);
            expect(result).toEqual(spawnPoint);
        });

        it('should find adjacent position if spawn point is occupied', () => {
            const spawnPoint = { row: 0, col: 0 }; // Occupied by player1
            const result = service.findValidRespawnPosition(spawnPoint, mockPlayers);
            expect(result).not.toEqual(spawnPoint);
            expect(result).toBeDefined();
        });

        it('should use fallback position if all adjacent positions are occupied', () => {
            const manyPlayers = [
                ...mockPlayers,
                { position: { row: -1, col: 0 } },
                { position: { row: 1, col: 0 } },
                { position: { row: 0, col: -1 } },
                { position: { row: 0, col: 1 } },
                { position: { row: -1, col: -1 } },
                { position: { row: -1, col: 1 } },
                { position: { row: 1, col: -1 } },
                { position: { row: 1, col: 1 } },
            ] as SessionParticipant[];

            const spawnPoint = { row: 0, col: 0 };
            const result = service.findValidRespawnPosition(spawnPoint, manyPlayers);
            expect(result).toEqual({ row: 2, col: 2 });
        });

        it('should handle all adjacent positions occupied', () => {
            const spawnPoint = { row: 1, col: 1 };
            const players = [
                { position: { row: 0, col: 0 } },
                { position: { row: 0, col: 1 } },
                { position: { row: 0, col: 2 } },
                { position: { row: 1, col: 0 } },
                { position: { row: 1, col: 1 } },
                { position: { row: 1, col: 2 } },
                { position: { row: 2, col: 0 } },
                { position: { row: 2, col: 1 } },
                { position: { row: 2, col: 2 } },
            ] as SessionParticipant[];

            const result = service.findValidRespawnPosition(spawnPoint, players);
            expect(result).toBeDefined();
            expect(result).not.toEqual(spawnPoint);
            expect(service.isPositionOccupied(result, players)).toBe(false);
        });

        it('should handle edge of map spawn points', () => {
            const spawnPoint = { row: 0, col: 0 };
            const players = [
                { position: { row: 0, col: 1 } },
                { position: { row: 1, col: 0 } },
                { position: { row: 1, col: 1 } },
            ] as SessionParticipant[];

            const result = service.findValidRespawnPosition(spawnPoint, players);
            expect(result).toBeDefined();
            expect(result).not.toEqual(spawnPoint);
            expect(service.isPositionOccupied(result, players)).toBe(false);
        });
    });

    describe('isPositionOccupied', () => {
        it('should return true for occupied position', () => {
            const position = { row: 0, col: 0 };
            expect(service.isPositionOccupied(position, mockPlayers)).toBe(true);
        });

        it('should return false for unoccupied position', () => {
            const position = { row: 2, col: 2 };
            expect(service.isPositionOccupied(position, mockPlayers)).toBe(false);
        });
    });

    describe('isPositionBlocked', () => {
        it('should return true for position with blocking object', () => {
            const position = { row: 0, col: 1 }; // Trap position
            const tile = { type: TileType.Grass, position: { row: 0, col: 1 } };
            const context = {
                terrain: mockTerrain,
                objects: mockObjects,
                objectMap: new Map(mockObjects.map((obj) => [`${obj.position.row},${obj.position.col}`, obj])),
                movementPoints: 2,
                visitedPositions: new Set<string>(),
                costToReach: new Map<string, number>(),
                reachablePositions: [] as GridCoordinate[],
            };

            expect(service.isPositionBlocked(position, tile, context)).toBe(true);
        });

        it('should return true for door with gate', () => {
            const position = { row: 1, col: 1 }; // Gate position
            const tile = { type: TileType.Door, position: { row: 1, col: 1 } };
            const context = {
                terrain: mockTerrain,
                objects: mockObjects,
                objectMap: new Map(mockObjects.map((obj) => [`${obj.position.row},${obj.position.col}`, obj])),
                movementPoints: 2,
                visitedPositions: new Set<string>(),
                costToReach: new Map<string, number>(),
                reachablePositions: [] as GridCoordinate[],
            };

            expect(service.isPositionBlocked(position, tile, context)).toBe(true);
        });

        it('should return false for unblocked position', () => {
            const position = { row: 0, col: 0 };
            const tile = { type: TileType.Grass, position: { row: 0, col: 0 } };
            const context = {
                terrain: mockTerrain,
                objects: mockObjects,
                objectMap: new Map(mockObjects.map((obj) => [`${obj.position.row},${obj.position.col}`, obj])),
                movementPoints: 2,
                visitedPositions: new Set<string>(),
                costToReach: new Map<string, number>(),
                reachablePositions: [] as GridCoordinate[],
            };

            expect(service.isPositionBlocked(position, tile, context)).toBe(false);
        });

        it('should handle different object types', () => {
            const position = { row: 0, col: 0 };
            const tile = { type: TileType.Grass, position };
            const context = {
                terrain: mockTerrain,
                objects: [
                    { type: ItemType.Potion, position },
                    { type: ItemType.Trap, position: { row: 1, col: 1 } },
                ],
                objectMap: new Map(),
                movementPoints: 2,
                visitedPositions: new Set<string>(),
                costToReach: new Map<string, number>(),
                reachablePositions: [] as GridCoordinate[],
            };

            expect(service.isPositionBlocked(position, tile, context)).toBe(false);
        });

        it('should handle wall tiles', () => {
            const position = { row: 0, col: 2 }; // Wall tile position
            const tile = { type: TileType.Wall, position };
            const context = {
                terrain: mockTerrain,
                objects: [],
                objectMap: new Map(),
                movementPoints: 2,
                visitedPositions: new Set<string>(),
                costToReach: new Map<string, number>(),
                reachablePositions: [] as GridCoordinate[],
            };

            expect(service.isPositionBlocked(position, tile, context)).toBe(true);
        });
    });

    describe('isOutOfBounds', () => {
        it('should return true for position outside terrain', () => {
            expect(service.isOutOfBounds({ row: -1, col: 0 }, mockTerrain)).toBe(true);
            expect(service.isOutOfBounds({ row: 0, col: -1 }, mockTerrain)).toBe(true);
            expect(service.isOutOfBounds({ row: 3, col: 0 }, mockTerrain)).toBe(true);
            expect(service.isOutOfBounds({ row: 0, col: 3 }, mockTerrain)).toBe(true);
        });

        it('should return false for position inside terrain', () => {
            expect(service.isOutOfBounds({ row: 0, col: 0 }, mockTerrain)).toBe(false);
            expect(service.isOutOfBounds({ row: 2, col: 2 }, mockTerrain)).toBe(false);
        });
    });
});
