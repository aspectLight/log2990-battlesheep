import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { TerrainTile, WorldObject } from '@app/modules/live-session/models/world-map.model';
import { GridPositionService } from '@app/modules/live-session/services/grid-position.service';
import { MovementCalculatorService } from '@app/modules/live-session/services/movement-calculator.service';
import { PathFinderService } from '@app/modules/live-session/services/path-finder-facade.service';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';

describe('MovementCalculatorService', () => {
    let service: MovementCalculatorService;
    let pathFinderMock: jest.Mocked<PathFinderService>;
    let gridPositionMock: jest.Mocked<GridPositionService>;

    // Test constants
    const mockTerrain: TerrainTile[][] = [
        [
            { position: { row: 0, col: 0 }, type: TileType.Grass },
            { position: { row: 0, col: 1 }, type: TileType.Grass },
            { position: { row: 0, col: 2 }, type: TileType.Grass },
        ],
        [
            { position: { row: 1, col: 0 }, type: TileType.Grass },
            { position: { row: 1, col: 1 }, type: TileType.Wall },
            { position: { row: 1, col: 2 }, type: TileType.Grass },
        ],
        [
            { position: { row: 2, col: 0 }, type: TileType.Grass },
            { position: { row: 2, col: 1 }, type: TileType.Grass },
            { position: { row: 2, col: 2 }, type: TileType.Grass },
        ],
    ];

    const mockObjects: WorldObject[] = [{ position: { row: 0, col: 2 }, type: ItemType.Trap }];
    const mockStartPosition: GridCoordinate = { row: 0, col: 0 };
    const mockDestination: GridCoordinate = { row: 2, col: 2 };
    const mockPath: GridCoordinate[] = [
        { row: 0, col: 0 },
        { row: 0, col: 1 },
        { row: 1, col: 2 },
        { row: 2, col: 2 },
    ];

    // Helper function to create mock player
    const createMockPlayer = (id: string, position: GridCoordinate): SessionParticipant => ({
        id,
        name: `Player ${id}`,
        avatar: Avatar.BlueWarrior,
        spawnPoint: { ...position },
        position,
        attributeModifier: Attribute.Attack,
        attributes: {
            [Attribute.Attack]: 10,
            [Attribute.Defense]: 10,
            [Attribute.Health]: 100,
            [Attribute.Speed]: 5,
        },
        maxAttributes: {
            [Attribute.Attack]: 20,
            [Attribute.Defense]: 20,
            [Attribute.Health]: 200,
            [Attribute.Speed]: 10,
        },
        combatsWon: 0,
        hasAbandoned: false,
        actionsPerRound: 1,
    });

    beforeEach(async () => {
        // Create mocks for dependencies
        pathFinderMock = {
            findShortestPath: jest.fn(),
            calculateMovementCost: jest.fn(),
        } as unknown as jest.Mocked<PathFinderService>;

        gridPositionMock = {
            isPositionOccupied: jest.fn(),
            isPositionBlocked: jest.fn(),
            isOutOfBounds: jest.fn(),
            getTileCost: jest.fn(),
            getTileAt: jest.fn(),
            getPositionKey: jest.fn(),
            getDirections: jest.fn(),
        } as unknown as jest.Mocked<GridPositionService>;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                MovementCalculatorService,
                { provide: PathFinderService, useValue: pathFinderMock },
                { provide: GridPositionService, useValue: gridPositionMock },
            ],
        }).compile();

        service = module.get<MovementCalculatorService>(MovementCalculatorService);

        // Basic mock implementations
        gridPositionMock.getPositionKey.mockImplementation((pos) => `${pos.row},${pos.col}`);
        gridPositionMock.getDirections.mockReturnValue([
            { row: -1, col: 0 }, // Up
            { row: 0, col: 1 }, // Right
            { row: 1, col: 0 }, // Down
            { row: 0, col: -1 }, // Left
        ]);

        // Add default mock to prevent terrain access errors
        // This is critical to prevent the error: TypeError: Cannot read properties of undefined (reading '0')
        gridPositionMock.isOutOfBounds.mockImplementation((pos) => {
            return pos.row < 0 || pos.row >= 3 || pos.col < 0 || pos.col >= 3;
        });

        // Mock logger to avoid console output during tests
        jest.spyOn(Logger.prototype, 'log').mockImplementation(jest.fn());
        jest.spyOn(Logger.prototype, 'warn').mockImplementation(jest.fn());
    });

    afterEach(() => {
        jest.clearAllMocks();
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('calculatePossibleMoves', () => {
        it('should return empty array if movement points are 0 or less', () => {
            const result = service.calculatePossibleMoves(mockTerrain, mockObjects, mockStartPosition, { maxPoints: 0 });
            expect(result).toEqual([]);
        });

        it('should call findPath for validation of positions', () => {
            // Set up proper mocks to allow BFS to execute without errors
            gridPositionMock.isOutOfBounds.mockImplementation((pos) => {
                return pos.row < 0 || pos.row >= 3 || pos.col < 0 || pos.col >= 3;
            });
            gridPositionMock.isPositionBlocked.mockReturnValue(false);
            gridPositionMock.getTileAt.mockImplementation((pos) => {
                // Return the actual tile if it exists in our mock terrain
                if (pos.row >= 0 && pos.row < 3 && pos.col >= 0 && pos.col < 3) {
                    return mockTerrain[pos.row][pos.col];
                }
                // Return a default tile otherwise
                return { position: { row: 0, col: 0 }, type: TileType.Grass };
            });
            gridPositionMock.getTileCost.mockReturnValue(1);

            // Set up pathFinder to validate positions
            pathFinderMock.findShortestPath.mockImplementation((params) => {
                return [params.start, params.destination];
            });

            const result = service.calculatePossibleMoves(mockTerrain, mockObjects, mockStartPosition, { maxPoints: 2 });

            expect(result.length).toBeGreaterThan(0);
            expect(pathFinderMock.findShortestPath).toHaveBeenCalled();
        });

        it('should exclude positions that are occupied by players', () => {
            const blockingPlayer = createMockPlayer('p1', { row: 0, col: 1 });

            // Set up proper mocks to allow BFS to execute without errors
            gridPositionMock.isOutOfBounds.mockImplementation((pos) => {
                return pos.row < 0 || pos.row >= 3 || pos.col < 0 || pos.col >= 3;
            });
            gridPositionMock.isPositionBlocked.mockReturnValue(false);
            gridPositionMock.getTileAt.mockImplementation((pos) => {
                if (pos.row >= 0 && pos.row < 3 && pos.col >= 0 && pos.col < 3) {
                    return mockTerrain[pos.row][pos.col];
                }
                return { position: { row: 0, col: 0 }, type: TileType.Grass };
            });
            gridPositionMock.getTileCost.mockReturnValue(1);

            // Mock player occupation
            gridPositionMock.isPositionOccupied.mockImplementation((pos, players) => {
                if (!players) return false;
                return pos.row === 0 && pos.col === 1; // Block (0,1)
            });

            // Set up pathFinder to validate positions
            pathFinderMock.findShortestPath.mockImplementation((params) => {
                return [params.start, params.destination];
            });

            const result = service.calculatePossibleMoves(mockTerrain, mockObjects, mockStartPosition, {
                maxPoints: 2,
                avoidPlayers: [blockingPlayer],
            });

            expect(gridPositionMock.isPositionOccupied).toHaveBeenCalled();
            // The occupied position (0,1) should not be in the results
            expect(result.find((pos) => pos.row === 0 && pos.col === 1)).toBeUndefined();
        });

        it('should filter out positions with high movement cost exceeding maxPoints', () => {
            // Set up proper mocks to allow BFS to execute without errors
            gridPositionMock.isOutOfBounds.mockImplementation((pos) => {
                return pos.row < 0 || pos.row >= 3 || pos.col < 0 || pos.col >= 3;
            });
            gridPositionMock.isPositionBlocked.mockReturnValue(false);
            gridPositionMock.getTileAt.mockImplementation((pos) => {
                if (pos.row >= 0 && pos.row < 3 && pos.col >= 0 && pos.col < 3) {
                    return mockTerrain[pos.row][pos.col];
                }
                return { position: { row: 0, col: 0 }, type: TileType.Grass };
            });

            // This is key to covering line 151 - make the adjacent tile cost more than max points
            gridPositionMock.getTileCost.mockImplementation((tile) => {
                // Make the right tile (0,1) extremely expensive (3 points)
                if (tile.position.row === 0 && tile.position.col === 1) {
                    return 3;
                }
                return 1;
            });

            // Set up pathFinder to validate positions
            pathFinderMock.findShortestPath.mockImplementation((params) => {
                return [params.start, params.destination];
            });

            const result = service.calculatePossibleMoves(mockTerrain, mockObjects, mockStartPosition, { maxPoints: 2 });

            // The expensive position (0,1) should not be included since its cost exceeds maxPoints
            expect(result.find((pos) => pos.row === 0 && pos.col === 1)).toBeUndefined();
        });
    });

    describe('findPath', () => {
        it('should return empty path and infinity cost if no path is found', () => {
            pathFinderMock.findShortestPath.mockReturnValue([]);

            const mapContext = { terrain: mockTerrain, objects: mockObjects };
            const result = service.findPath(mapContext, mockStartPosition, mockDestination);

            expect(result).toEqual({ path: [], cost: Infinity });
            expect(pathFinderMock.findShortestPath).toHaveBeenCalledWith({
                terrain: mockTerrain,
                objects: mockObjects,
                start: mockStartPosition,
                destination: mockDestination,
                otherPlayers: undefined,
            });
        });

        it('should return path and calculate cost correctly', () => {
            pathFinderMock.findShortestPath.mockReturnValue(mockPath);
            gridPositionMock.getTileAt.mockImplementation((pos) => {
                for (let i = 0; i < mockTerrain.length; i++) {
                    for (let j = 0; j < mockTerrain[i].length; j++) {
                        if (mockTerrain[i][j].position.row === pos.row && mockTerrain[i][j].position.col === pos.col) {
                            return mockTerrain[i][j];
                        }
                    }
                }
                return mockTerrain[0][0]; // fallback
            });
            gridPositionMock.getTileCost.mockReturnValue(1);

            const mapContext = { terrain: mockTerrain, objects: mockObjects };
            const result = service.findPath(mapContext, mockStartPosition, mockDestination);

            expect(result).toEqual({ path: mockPath, cost: mockPath.length - 1 });
        });

        it('should pass avoidPlayers parameter to pathFinder', () => {
            const avoidPlayers = [createMockPlayer('p1', { row: 1, col: 1 })];
            pathFinderMock.findShortestPath.mockReturnValue(mockPath);
            gridPositionMock.getTileAt.mockReturnValue(mockTerrain[0][0]);
            gridPositionMock.getTileCost.mockReturnValue(1);

            const mapContext = { terrain: mockTerrain, objects: mockObjects };
            service.findPath(mapContext, mockStartPosition, mockDestination, avoidPlayers);

            expect(pathFinderMock.findShortestPath).toHaveBeenCalledWith({
                terrain: mockTerrain,
                objects: mockObjects,
                start: mockStartPosition,
                destination: mockDestination,
                otherPlayers: avoidPlayers,
            });
        });

        it('should handle paths with varying tile costs', () => {
            pathFinderMock.findShortestPath.mockReturnValue(mockPath);
            gridPositionMock.getTileAt.mockImplementation((pos) => {
                // Return a specific tile for each position
                for (let i = 0; i < mockTerrain.length; i++) {
                    for (let j = 0; j < mockTerrain[i].length; j++) {
                        if (mockTerrain[i][j].position.row === pos.row && mockTerrain[i][j].position.col === pos.col) {
                            return mockTerrain[i][j];
                        }
                    }
                }
                return mockTerrain[0][0]; // fallback
            });

            // Make one tile more expensive
            gridPositionMock.getTileCost.mockImplementation((tile) => {
                if (tile.position.row === 1 && tile.position.col === 2) {
                    return 2;
                }
                return 1;
            });

            const mapContext = { terrain: mockTerrain, objects: mockObjects };
            const result = service.findPath(mapContext, mockStartPosition, mockDestination);

            // Total cost should be 3 (normal tiles) + 1 (expensive tile) = 4
            expect(result.cost).toBe(4);
        });
    });

    // Testing behaviors through public methods
    describe('edge cases and behaviors', () => {
        beforeEach(() => {
            // Comprehensive mocks to prevent terrain access errors
            gridPositionMock.isOutOfBounds.mockImplementation((pos) => {
                return pos.row < 0 || pos.row >= 3 || pos.col < 0 || pos.col >= 3;
            });
            gridPositionMock.isPositionBlocked.mockReturnValue(false);
            gridPositionMock.getTileAt.mockImplementation((pos) => {
                if (pos.row >= 0 && pos.row < 3 && pos.col >= 0 && pos.col < 3) {
                    return mockTerrain[pos.row][pos.col];
                }
                return { position: { row: 0, col: 0 }, type: TileType.Grass };
            });
            gridPositionMock.getTileCost.mockReturnValue(1);
            pathFinderMock.findShortestPath.mockImplementation((params) => [params.start, params.destination]);
        });

        it('should handle out of bounds positions', () => {
            // Already set up in beforeEach
            const result = service.calculatePossibleMoves(mockTerrain, mockObjects, mockStartPosition, { maxPoints: 2 });

            expect(gridPositionMock.isOutOfBounds).toHaveBeenCalled();
            // Should still have positions to explore since some are valid
            expect(result.length).toBeGreaterThan(0);
        });

        it('should handle blocked positions', () => {
            // Make right position blocked
            gridPositionMock.isPositionBlocked.mockImplementation((pos) => {
                return pos.row === 0 && pos.col === 1;
            });

            const result = service.calculatePossibleMoves(mockTerrain, mockObjects, mockStartPosition, { maxPoints: 2 });

            expect(gridPositionMock.isPositionBlocked).toHaveBeenCalled();
            // Should not contain the blocked position
            expect(result.find((pos) => pos.row === 0 && pos.col === 1)).toBeUndefined();
        });

        it('should handle impassable tiles (negative cost)', () => {
            // Make one position have negative cost (impassable)
            gridPositionMock.getTileCost.mockImplementation((tile) => {
                if (tile.position.row === 0 && tile.position.col === 1) {
                    return -1;
                }
                return 1;
            });

            const result = service.calculatePossibleMoves(mockTerrain, mockObjects, mockStartPosition, { maxPoints: 2 });

            // Should not contain the impassable position
            expect(result.find((pos) => pos.row === 0 && pos.col === 1)).toBeUndefined();
        });

        it('should respect movement point limits', () => {
            // Set up a path that exceeds movement points
            pathFinderMock.findShortestPath.mockImplementation((params) => {
                const { destination } = params;
                if (destination.row === 2 && destination.col === 2) {
                    // Return a long path
                    return [mockStartPosition, { row: 0, col: 1 }, { row: 1, col: 1 }, { row: 2, col: 1 }, destination];
                }
                // Short path for other destinations
                return [mockStartPosition, destination];
            });

            const result = service.calculatePossibleMoves(mockTerrain, mockObjects, mockStartPosition, { maxPoints: 3 });

            // Should not contain positions that require more than maxPoints to reach
            expect(result.find((pos) => pos.row === 2 && pos.col === 2)).toBeUndefined();
        });

        it('should skip the start position', () => {
            const result = service.calculatePossibleMoves(mockTerrain, mockObjects, mockStartPosition, { maxPoints: 3 });

            // Start position should not be in the results
            expect(result.find((pos) => pos.row === mockStartPosition.row && pos.col === mockStartPosition.col)).toBeUndefined();
        });
    });
});
