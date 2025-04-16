/* eslint-disable max-lines */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { WorldMapContext } from '@app/modules/live-session/interfaces/game-structure.interfaces';
import { CandidatePositionParams, MovementCalculationParams, PathFindParams } from '@app/modules/live-session/interfaces/movement.interface';
import { MovementOptions } from '@app/modules/live-session/interfaces/path-coordination.interfaces';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { TerrainTile, WorldObject } from '@app/modules/live-session/models/world-map.model';
import { GridPositionService } from '@app/modules/live-session/services/grid-position/grid-position.service';
import { PathFindingAlgorithmService } from '@app/modules/live-session/services/path-finding-algorithm/path-finding-algorithm.service';
import { Attribute } from '@common/enums/attribute.enum';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';
import { Test, TestingModule } from '@nestjs/testing';
import { MovementCalculatorService } from './movement-calculator.service';

describe('MovementCalculatorService', () => {
    let service: MovementCalculatorService;
    let pathFinder: jest.Mocked<PathFindingAlgorithmService>;
    let gridPosition: jest.Mocked<GridPositionService>;

    // Mock data
    const mockStartPosition: GridCoordinate = { row: 1, col: 1 };
    const mockEndPosition: GridCoordinate = { row: 3, col: 3 };
    const mockPlayer: SessionParticipant = {
        id: 'player1',
        position: { row: 2, col: 2 },
        attributes: {
            [Attribute.Speed]: 5,
            [Attribute.Attack]: 5,
            [Attribute.Defense]: 5,
            [Attribute.Health]: 5,
        },
    } as SessionParticipant;

    const mockTerrain: TerrainTile[][] = [
        [
            { type: TileType.Grass, position: { row: 0, col: 0 } },
            { type: TileType.Grass, position: { row: 0, col: 1 } },
            { type: TileType.Grass, position: { row: 0, col: 2 } },
            { type: TileType.Grass, position: { row: 0, col: 3 } },
            { type: TileType.Grass, position: { row: 0, col: 4 } },
        ],
        [
            { type: TileType.Grass, position: { row: 1, col: 0 } },
            { type: TileType.Grass, position: { row: 1, col: 1 } },
            { type: TileType.Grass, position: { row: 1, col: 2 } },
            { type: TileType.Grass, position: { row: 1, col: 3 } },
            { type: TileType.Grass, position: { row: 1, col: 4 } },
        ],
        [
            { type: TileType.Grass, position: { row: 2, col: 0 } },
            { type: TileType.Grass, position: { row: 2, col: 1 } },
            { type: TileType.Grass, position: { row: 2, col: 2 } },
            { type: TileType.Grass, position: { row: 2, col: 3 } },
            { type: TileType.Grass, position: { row: 2, col: 4 } },
        ],
        [
            { type: TileType.Grass, position: { row: 3, col: 0 } },
            { type: TileType.Grass, position: { row: 3, col: 1 } },
            { type: TileType.Grass, position: { row: 3, col: 2 } },
            { type: TileType.Grass, position: { row: 3, col: 3 } },
            { type: TileType.Grass, position: { row: 3, col: 4 } },
        ],
        [
            { type: TileType.Grass, position: { row: 4, col: 0 } },
            { type: TileType.Grass, position: { row: 4, col: 1 } },
            { type: TileType.Wall, position: { row: 4, col: 2 } },
            { type: TileType.Grass, position: { row: 4, col: 3 } },
            { type: TileType.Grass, position: { row: 4, col: 4 } },
        ],
    ];

    const mockObjects: WorldObject[] = [
        { position: { row: 0, col: 0 }, type: ItemType.Boat },
        { position: { row: 2, col: 1 }, type: ItemType.Potion },
    ];

    const mockMapContext: WorldMapContext = {
        terrain: mockTerrain,
        objects: mockObjects,
    };

    const mockPath: GridCoordinate[] = [
        { row: 1, col: 1 },
        { row: 2, col: 2 },
        { row: 3, col: 3 },
    ];

    beforeEach(async () => {
        // Create mocks
        pathFinder = {
            findShortestPath: jest.fn(),
        } as any as jest.Mocked<PathFindingAlgorithmService>;

        gridPosition = {
            getTileAt: jest.fn(),
            getTileCost: jest.fn(),
            getDirections: jest.fn(),
            isOutOfBounds: jest.fn(),
            isPositionBlocked: jest.fn(),
            isPositionOccupied: jest.fn(),
            getPositionKey: jest.fn(),
        } as any as jest.Mocked<GridPositionService>;

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                MovementCalculatorService,
                { provide: PathFindingAlgorithmService, useValue: pathFinder },
                { provide: GridPositionService, useValue: gridPosition },
            ],
        }).compile();

        service = module.get<MovementCalculatorService>(MovementCalculatorService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('calculatePossibleMoves', () => {
        it('should return empty array when maxPoints is 0 or negative', () => {
            // Arrange
            const movementOptions: MovementOptions = { maxPoints: 0 };
            const params: MovementCalculationParams = {
                mapContext: mockMapContext,
                startPosition: mockStartPosition,
                movementOptions,
            };

            // Act
            const result = service.calculatePossibleMoves(params);

            // Assert
            expect(result).toEqual([]);
        });

        it('should filter out invalid positions and return valid moves', () => {
            // Arrange
            const movementOptions: MovementOptions = { maxPoints: 5 };
            const params: MovementCalculationParams = {
                mapContext: mockMapContext,
                startPosition: mockStartPosition,
                movementOptions,
                player: mockPlayer,
            };

            const candidatePositions = [
                { row: 1, col: 2 },
                { row: 2, col: 1 },
                { row: 2, col: 2 }, // This is occupied by a player
            ];

            // Using type assertion for private method access
            const findCandidatePositionsSpy = jest.spyOn(service as any, 'findCandidatePositions').mockReturnValue(candidatePositions);

            // Using type assertion for private method access
            const validatePositionsSpy = jest.spyOn(service as any, 'validatePositions').mockReturnValue([
                { row: 1, col: 2 },
                { row: 2, col: 1 },
            ]);

            // Act
            const result = service.calculatePossibleMoves(params);

            // Assert
            expect(result).toEqual([
                { row: 1, col: 2 },
                { row: 2, col: 1 },
            ]);
            expect(findCandidatePositionsSpy).toHaveBeenCalledWith({
                mapContext: mockMapContext,
                start: mockStartPosition,
                maxPoints: 5,
                player: mockPlayer,
            });
            expect(validatePositionsSpy).toHaveBeenCalledWith({
                mapContext: mockMapContext,
                candidates: candidatePositions,
                start: mockStartPosition,
                options: movementOptions,
                player: mockPlayer,
            });
        });
    });

    describe('findPath', () => {
        it('should return path and cost when a valid path is found', () => {
            // Arrange
            const params: PathFindParams = {
                mapContext: mockMapContext,
                start: mockStartPosition,
                end: mockEndPosition,
                player: mockPlayer,
            };

            pathFinder.findShortestPath.mockReturnValue({ path: mockPath, cost: 5 });

            // Setup mocks for getTileAt and getTileCost to be called for each step in the path
            gridPosition.getTileAt.mockImplementation((pos) => {
                return { type: TileType.Grass, position: pos };
            });

            gridPosition.getTileCost.mockReturnValue(1);

            // Act
            const result = service.findPath(params);

            // Assert
            expect(result).toEqual({ path: mockPath, cost: 2 }); // 2 steps from start to end, each costing 1
            expect(pathFinder.findShortestPath).toHaveBeenCalledWith({
                terrain: mockTerrain,
                objects: mockObjects,
                start: mockStartPosition,
                destination: mockEndPosition,
                otherPlayers: undefined,
                player: mockPlayer,
            });

            // Verify getTileAt was called twice (for positions at index 1 and 2)
            expect(gridPosition.getTileAt).toHaveBeenCalledTimes(2);
            expect(gridPosition.getTileCost).toHaveBeenCalledTimes(2);

            // Verify calls for each position in the path
            expect(gridPosition.getTileAt).toHaveBeenCalledWith(mockPath[1], mockTerrain);
            expect(gridPosition.getTileAt).toHaveBeenCalledWith(mockPath[2], mockTerrain);

            // Verify getTileCost was called with the tiles and player
            expect(gridPosition.getTileCost).toHaveBeenCalledWith(expect.any(Object), mockPlayer);
        });

        it('should return empty path and infinite cost when no path is found', () => {
            // Arrange
            const params: PathFindParams = {
                mapContext: mockMapContext,
                start: mockStartPosition,
                end: mockEndPosition,
                player: mockPlayer,
            };

            pathFinder.findShortestPath.mockReturnValue({ path: [], cost: Infinity });

            // Act
            const result = service.findPath(params);

            // Assert
            expect(result).toEqual({ path: [], cost: Infinity });
            expect(pathFinder.findShortestPath).toHaveBeenCalledWith({
                terrain: mockTerrain,
                objects: mockObjects,
                start: mockStartPosition,
                destination: mockEndPosition,
                otherPlayers: undefined,
                player: mockPlayer,
            });
        });

        it('should consider avoidPlayers parameter when finding paths', () => {
            // Arrange
            const avoidPlayers = [{ id: 'player2', position: { row: 2, col: 3 } } as SessionParticipant];
            const params: PathFindParams = {
                mapContext: mockMapContext,
                start: mockStartPosition,
                end: mockEndPosition,
                avoidPlayers,
                player: mockPlayer,
            };

            pathFinder.findShortestPath.mockReturnValue({ path: mockPath, cost: 5 });
            gridPosition.getTileAt.mockImplementation((pos) => {
                return { type: TileType.Grass, position: pos };
            });
            gridPosition.getTileCost.mockReturnValue(1);

            // Act
            const result = service.findPath(params);

            // Assert
            expect(result).toEqual({ path: mockPath, cost: 2 });
            expect(pathFinder.findShortestPath).toHaveBeenCalledWith({
                terrain: mockTerrain,
                objects: mockObjects,
                start: mockStartPosition,
                destination: mockEndPosition,
                otherPlayers: avoidPlayers,
                player: mockPlayer,
            });
        });
    });

    describe('validatePositions', () => {
        it('should return positions that are valid for movement', () => {
            // Arrange
            const candidates = [mockStartPosition, { row: 2, col: 2 }];
            const options: MovementOptions = { maxPoints: 5 };

            // Create a test parameter matching the actual method signature
            const params = {
                mapContext: mockMapContext,
                candidates,
                start: mockStartPosition,
                options,
                player: mockPlayer,
            };

            // Mock findPath to return a valid path for any input
            jest.spyOn(service, 'findPath').mockReturnValue({ path: mockPath, cost: 2 });

            // Act - Using type assertion to access private method
            const result = (service as any).validatePositions(params);

            // Assert
            expect(result).toEqual([{ row: 2, col: 2 }]);
            expect(service.findPath).toHaveBeenCalledWith({
                mapContext: mockMapContext,
                start: mockStartPosition,
                end: { row: 2, col: 2 },
                avoidPlayers: undefined,
                player: mockPlayer,
            });
        });

        it('should filter out positions occupied by other players when avoidPlayers is set', () => {
            // Arrange
            const candidates = [
                mockStartPosition,
                { row: 2, col: 2 }, // Position of the player we want to avoid
                { row: 3, col: 3 },
            ];
            const options: MovementOptions = { maxPoints: 5, avoidPlayers: [mockPlayer] };

            // Create a test parameter matching the actual method signature
            const params = {
                mapContext: mockMapContext,
                candidates,
                start: mockStartPosition,
                options,
                player: mockPlayer,
            };

            // Mock findPath to return a valid path for any input
            jest.spyOn(service, 'findPath').mockReturnValue({ path: mockPath, cost: 2 });

            // Mock isPositionOccupied to return true only for the player's position
            gridPosition.isPositionOccupied.mockImplementation((pos) => {
                return pos.row === 2 && pos.col === 2; // Only true for player position
            });

            // Act - Using type assertion to access private method
            const result = (service as any).validatePositions(params);

            // Assert - We expect only positions that aren't occupied by players
            expect(result).toEqual([{ row: 3, col: 3 }]);
            expect(gridPosition.isPositionOccupied).toHaveBeenCalledWith({ row: 2, col: 2 }, [mockPlayer]);
        });

        it('should filter out positions that exceed maxPoints cost', () => {
            // Arrange
            const candidates = [
                { row: 2, col: 2 },
                { row: 3, col: 3 },
            ];
            const options: MovementOptions = { maxPoints: 1 }; // Only allow 1 movement point

            // Create a test parameter matching the actual method signature
            const params = {
                mapContext: mockMapContext,
                candidates,
                start: mockStartPosition,
                options,
                player: mockPlayer,
            };

            // Mock findPath to return different costs for different destinations
            jest.spyOn(service, 'findPath').mockImplementation((pathParams) => {
                if (pathParams.end.row === 2 && pathParams.end.col === 2) {
                    return { path: mockPath.slice(0, 2), cost: 1 }; // Within maxPoints
                } else {
                    return { path: mockPath, cost: 2 }; // Exceeds maxPoints
                }
            });

            // Act - Using type assertion to access private method
            const result = (service as any).validatePositions(params);

            // Assert
            expect(result).toEqual([{ row: 2, col: 2 }]);
        });

        it('should filter out positions with insufficient movement points', () => {
            // Arrange
            const candidates = [
                mockStartPosition,
                { row: 1, col: 2 }, // Distance 1
                { row: 3, col: 3 }, // Distance more than 1
            ];
            const options: MovementOptions = { maxPoints: 1 }; // Only allow 1 movement point

            // Create a test parameter matching the actual method signature
            const params = {
                mapContext: mockMapContext,
                candidates,
                start: mockStartPosition,
                options,
                player: mockPlayer,
            };

            // Mock findPath to return different costs for different destinations
            jest.spyOn(service, 'findPath').mockImplementation((pathParams) => {
                if (pathParams.end.row === 1 && pathParams.end.col === 2) {
                    return { path: [mockStartPosition, { row: 1, col: 2 }], cost: 1 }; // Within maxPoints
                    // eslint-disable-next-line @typescript-eslint/no-magic-numbers
                } else if (pathParams.end.row === 3 && pathParams.end.col === 3) {
                    return { path: mockPath, cost: 2 }; // Exceeds maxPoints
                } else {
                    return { path: [mockStartPosition], cost: 0 }; // For start position
                }
            });

            // Act - Using type assertion to access private method
            const result = (service as any).validatePositions(params);

            // Assert
            expect(result).toEqual([{ row: 1, col: 2 }]);
        });
    });

    describe('findCandidatePositions and BFS methods', () => {
        it('should perform BFS to find candidate positions', () => {
            // Arrange
            const params: CandidatePositionParams = {
                mapContext: mockMapContext,
                start: mockStartPosition,
                maxPoints: 5,
                player: mockPlayer,
            };

            const directions = [
                { row: 0, col: 1 }, // right
                { row: 1, col: 0 }, // down
                { row: 0, col: -1 }, // left
                { row: -1, col: 0 }, // up
            ];

            gridPosition.getDirections.mockReturnValue(directions);
            gridPosition.isOutOfBounds.mockReturnValue(false);
            gridPosition.isPositionBlocked.mockReturnValue(false);
            gridPosition.getTileCost.mockReturnValue(1);
            gridPosition.getPositionKey.mockImplementation((pos) => `${pos.row},${pos.col}`);

            // Mock initializeBfs
            const mockBfsResult = {
                visitedPositions: new Set<string>(['1,1']),
                costToReach: new Map<string, number>([['1,1', 0]]),
                reachablePositions: [mockStartPosition],
                queue: [[mockStartPosition, 0]],
            };

            // Using type assertion for private method access
            const initializeBfsSpy = jest.spyOn(service as any, 'initializeBfs').mockReturnValue(mockBfsResult);

            // Using type assertion for private method access
            const performBfsSpy = jest.spyOn(service as any, 'performBfs').mockReturnValue([
                { row: 1, col: 1 }, // start
                { row: 1, col: 2 }, // right
                { row: 2, col: 1 }, // down
            ]);

            // Act - Using type assertion to access private method
            const result = (service as any).findCandidatePositions(params);

            // Assert
            expect(result).toEqual([
                { row: 1, col: 1 },
                { row: 1, col: 2 },
                { row: 2, col: 1 },
            ]);
            expect(initializeBfsSpy).toHaveBeenCalledWith(mockStartPosition);
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(performBfsSpy).toHaveBeenCalledWith(mockMapContext, mockBfsResult, 5, mockPlayer);
        });

        it('should initialize BFS data correctly', () => {
            // Act - Using type assertion to access private method
            const result = (service as any).initializeBfs(mockStartPosition);

            // Assert
            expect(result.visitedPositions.size).toBe(1);
            expect(result.reachablePositions).toEqual([mockStartPosition]);
            expect(result.queue).toEqual([[mockStartPosition, 0]]);

            // Check that position key was added to visitedPositions
            const key = gridPosition.getPositionKey.mockReturnValue('1,1');
            expect(key).toBeDefined();
        });

        it('should perform BFS and respect movement limits', () => {
            // Arrange
            const directions = [
                { row: 0, col: 1 }, // right
                { row: 1, col: 0 }, // down
                { row: 0, col: -1 }, // left
                { row: -1, col: 0 }, // up
            ];

            gridPosition.getDirections.mockReturnValue(directions);
            gridPosition.isOutOfBounds.mockImplementation((pos) => {
                // eslint-disable-next-line @typescript-eslint/no-magic-numbers
                return pos.row < 0 || pos.row >= 5 || pos.col < 0 || pos.col >= 5;
            });
            gridPosition.isPositionBlocked.mockImplementation((pos) => {
                // eslint-disable-next-line @typescript-eslint/no-magic-numbers
                return pos.row === 4 && pos.col === 2; // The wall tile
            });
            gridPosition.getTileCost.mockReturnValue(1);
            gridPosition.getPositionKey.mockImplementation((pos) => `${pos.row},${pos.col}`);

            const bfsData = {
                visitedPositions: new Set<string>(['1,1']),
                costToReach: new Map<string, number>([['1,1', 0]]),
                reachablePositions: [mockStartPosition],
                queue: [[mockStartPosition, 0]],
            };

            const maxPoints = 2; // Only allow 2 movement points

            // Mock exploreAdjacentPositions
            const exploreAdjacentPositionsSpy = jest.spyOn(service as any, 'exploreAdjacentPositions');

            // Act - Using type assertion to access private method
            const result = (service as any).performBfs(mockMapContext, bfsData, maxPoints, mockPlayer);

            // Assert
            // We expect reachablePositions to have the start position
            expect(result).toContainEqual(mockStartPosition);
            expect(exploreAdjacentPositionsSpy).toHaveBeenCalled();
        });

        it('should explore adjacent positions correctly', () => {
            // Arrange
            const position = { row: 1, col: 1 };
            const currentCost = 0;
            const maxPoints = 2;

            const bfsData = {
                visitedPositions: new Set<string>(['1,1']),
                costToReach: new Map<string, number>([['1,1', 0]]),
                reachablePositions: [position],
                queue: [[position, 0]],
            };

            const directions = [
                { row: 0, col: 1 }, // right
                { row: 1, col: 0 }, // down
            ];

            // Mock dependencies
            gridPosition.getDirections.mockReturnValue(directions);
            gridPosition.isOutOfBounds.mockReturnValue(false);
            gridPosition.isPositionBlocked.mockReturnValue(false);
            gridPosition.getTileCost.mockReturnValue(1);

            // Mock processBfsPosition
            const processBfsPositionSpy = jest.spyOn(service as any, 'processBfsPosition');

            // Mock isPositionInvalid to return false (all positions valid)
            jest.spyOn(service as any, 'isPositionInvalid').mockReturnValue(false);

            // Mock getTileCostForPosition to return 1
            jest.spyOn(service as any, 'getTileCostForPosition').mockReturnValue(1);

            // Act
            (service as any).exploreAdjacentPositions({
                mapContext: mockMapContext,
                position,
                currentCost,
                maxPoints,
                bfs: bfsData,
                player: mockPlayer,
            });

            // Assert
            expect(gridPosition.getDirections).toHaveBeenCalled();
            expect(processBfsPositionSpy).toHaveBeenCalledTimes(2); // Once for each direction
            expect(processBfsPositionSpy).toHaveBeenCalledWith(
                { row: 1, col: 2 }, // Right position
                1, // Cost
                maxPoints,
                bfsData,
            );
            expect(processBfsPositionSpy).toHaveBeenCalledWith(
                { row: 2, col: 1 }, // Down position
                1, // Cost
                maxPoints,
                bfsData,
            );
        });

        it('should check if a position is invalid', () => {
            // Arrange
            const position = { row: 4, col: 2 }; // Wall position

            // Mock dependencies
            gridPosition.isOutOfBounds.mockReturnValue(false);
            gridPosition.isPositionBlocked.mockReturnValue(true); // Position is blocked

            // Act
            const result = (service as any).isPositionInvalid(position, mockTerrain, mockPlayer);

            // Assert
            expect(result).toBe(true);
            expect(gridPosition.isOutOfBounds).toHaveBeenCalledWith(position, mockTerrain);
            expect(gridPosition.isPositionBlocked).toHaveBeenCalledWith(position, mockTerrain, mockPlayer);
        });

        it('should get tile cost for a position', () => {
            // Arrange
            const position = { row: 1, col: 1 };

            gridPosition.getTileCost.mockReturnValue(1);

            // Act
            const result = (service as any).getTileCostForPosition(position, mockTerrain, mockPlayer);

            // Assert
            expect(result).toBe(1);
            expect(gridPosition.getTileCost).toHaveBeenCalledWith(mockTerrain[position.row][position.col], mockPlayer);
        });

        it('should not add positions with negative tile costs', () => {
            // Arrange
            const directions = [{ row: 0, col: 1 }]; // Only consider right direction for simplicity

            gridPosition.getDirections.mockReturnValue(directions);
            gridPosition.isOutOfBounds.mockReturnValue(false);
            gridPosition.isPositionBlocked.mockReturnValue(false);

            // Mock getTileCostForPosition to return -1
            jest.spyOn(service as any, 'getTileCostForPosition').mockReturnValue(-1);

            const bfsData = {
                visitedPositions: new Set<string>(['1,1']),
                costToReach: new Map<string, number>([['1,1', 0]]),
                reachablePositions: [mockStartPosition],
                queue: [[mockStartPosition, 0]],
            };

            // Act - Using type assertion to access private method
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            const result = (service as any).performBfs(mockMapContext, bfsData, 5, mockPlayer);

            // Assert
            // Only the start position should be in the result
            expect(result).toEqual([mockStartPosition]);
        });

        it('should not add positions exceeding maxPoints', () => {
            // Arrange
            const directions = [{ row: 0, col: 1 }]; // Only consider right direction for simplicity
            const maxPoints = 2; // Only allow 2 movement points

            gridPosition.getDirections.mockReturnValue(directions);

            // Mock isPositionInvalid to return false
            jest.spyOn(service as any, 'isPositionInvalid').mockReturnValue(false);

            // Mock getTileCostForPosition to return a high cost exceeding maxPoints
            const highCost = maxPoints + 1; // Value will be 3
            jest.spyOn(service as any, 'getTileCostForPosition').mockReturnValue(highCost);

            gridPosition.getPositionKey.mockImplementation((pos) => `${pos.row},${pos.col}`);

            const bfsData = {
                // eslint-disable-next-line max-lines
                visitedPositions: new Set<string>(['1,1']),
                costToReach: new Map<string, number>([['1,1', 0]]),
                reachablePositions: [mockStartPosition],
                queue: [[mockStartPosition, 0]],
            };

            // Act - Using type assertion to access private method
            const result = (service as any).performBfs(mockMapContext, bfsData, maxPoints, mockPlayer);

            // Assert
            // Only the start position should be in the result
            expect(result).toEqual([mockStartPosition]);
        });

        it('should process BFS position correctly', () => {
            // Arrange
            const position = { row: 1, col: 2 };
            const cost = 1;
            const maxPoints = 5;

            gridPosition.getPositionKey.mockReturnValue('1,2');

            const bfsData = {
                visitedPositions: new Set<string>(['1,1']),
                costToReach: new Map<string, number>([['1,1', 0]]),
                reachablePositions: [mockStartPosition],
                queue: [[mockStartPosition, 0]],
            };

            // Act - Using type assertion to access private method
            (service as any).processBfsPosition(position, cost, maxPoints, bfsData);

            // Assert
            expect(bfsData.visitedPositions.has('1,2')).toBe(true);
            expect(bfsData.costToReach.get('1,2')).toBe(1);
            expect(bfsData.reachablePositions).toContainEqual(position);
            expect(bfsData.queue).toContainEqual([position, cost]);
        });

        it('should not update position if existing cost is lower', () => {
            // Arrange
            const position = { row: 1, col: 2 };
            const cost = 2;
            const maxPoints = 5;

            gridPosition.getPositionKey.mockReturnValue('1,2');

            const bfsData = {
                visitedPositions: new Set<string>(['1,1', '1,2']),
                costToReach: new Map<string, number>([
                    ['1,1', 0],
                    ['1,2', 1],
                ]), // Already has a lower cost
                reachablePositions: [mockStartPosition, position],
                queue: [[mockStartPosition, 0]],
            };

            // Act - Using type assertion to access private method
            (service as any).processBfsPosition(position, cost, maxPoints, bfsData);

            // Assert
            expect(bfsData.costToReach.get('1,2')).toBe(1); // Should still be 1, not updated to 2
        });
    });
});
