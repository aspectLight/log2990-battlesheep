/* eslint-disable @typescript-eslint/no-empty-function */
/* eslint-disable max-lines */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { ShortestPathParams } from '@app/modules/live-session/interfaces/movement.interface';
import { PathfindingData } from '@app/modules/live-session/interfaces/path-coordination.interfaces';
import { TerrainContext } from '@app/modules/live-session/interfaces/validation-result.interface';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { TerrainTile, WorldObject } from '@app/modules/live-session/models/world-map.model';
import { PathAnalyzerService } from '@app/modules/live-session/services/path-analyzer/path-analyzer.service';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';
import { Test, TestingModule } from '@nestjs/testing';
import { PathFindingAlgorithmService } from './path-finding-algorithm.service';

describe('PathFindingAlgorithmService', () => {
    let service: PathFindingAlgorithmService;
    let pathAnalyzer: jest.Mocked<PathAnalyzerService>;

    // Mock grid coordinates for testing
    const mockStart: GridCoordinate = { row: 0, col: 0 };
    const mockDestination: GridCoordinate = { row: 2, col: 2 };

    // Mock terrain and objects for testing
    const mockTerrain: TerrainTile[][] = [
        [
            { position: { row: 0, col: 0 }, type: TileType.Grass },
            { position: { row: 0, col: 1 }, type: TileType.Grass },
            { position: { row: 0, col: 2 }, type: TileType.Grass },
        ],
        [
            { position: { row: 1, col: 0 }, type: TileType.Grass },
            { position: { row: 1, col: 1 }, type: TileType.Grass },
            { position: { row: 1, col: 2 }, type: TileType.Grass },
        ],
        [
            { position: { row: 2, col: 0 }, type: TileType.Grass },
            { position: { row: 2, col: 1 }, type: TileType.Grass },
            { position: { row: 2, col: 2 }, type: TileType.Grass },
        ],
    ];

    const mockObjects: WorldObject[] = [{ position: { row: 1, col: 1 }, type: ItemType.Boat }];

    const mockPlayer: SessionParticipant = {
        id: 'player1',
        position: { row: 1, col: 0 },
    } as SessionParticipant;

    beforeEach(async () => {
        // Create mocks
        pathAnalyzer = {
            isSamePosition: jest.fn(),
            isPositionOccupiedByPlayer: jest.fn(),
            createObjectMap: jest.fn(),
            getPositionKey: jest.fn(),
            calculateMovementCost: jest.fn(),
            isValidPositionForPath: jest.fn(),
            getTileCost: jest.fn(),
        } as unknown as jest.Mocked<PathAnalyzerService>;

        const module: TestingModule = await Test.createTestingModule({
            providers: [PathFindingAlgorithmService, { provide: PathAnalyzerService, useValue: pathAnalyzer }],
        }).compile();

        service = module.get<PathFindingAlgorithmService>(PathFindingAlgorithmService);
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    describe('findShortestPath', () => {
        it('should return a single-point path when start and destination are the same', () => {
            // Arrange
            const params: ShortestPathParams = {
                terrain: mockTerrain,
                objects: mockObjects,
                start: mockStart,
                destination: mockStart,
            };

            pathAnalyzer.isSamePosition.mockReturnValue(true);

            // Act
            const result = service.findShortestPath(params);

            // Assert
            expect(result).toEqual({ path: [mockStart], cost: 0 });
            expect(pathAnalyzer.isSamePosition).toHaveBeenCalledWith(mockStart, mockStart);
        });

        it('should return empty path and infinite cost when destination is occupied by player', () => {
            // Arrange
            const params: ShortestPathParams = {
                terrain: mockTerrain,
                objects: mockObjects,
                start: mockStart,
                destination: mockDestination,
                otherPlayers: [mockPlayer],
            };

            pathAnalyzer.isSamePosition.mockReturnValue(false);
            pathAnalyzer.isPositionOccupiedByPlayer.mockReturnValue(true);

            // Act
            const result = service.findShortestPath(params);

            // Assert
            expect(result).toEqual({ path: [], cost: Infinity });
            expect(pathAnalyzer.isSamePosition).toHaveBeenCalledWith(mockStart, mockDestination);
            expect(pathAnalyzer.isPositionOccupiedByPlayer).toHaveBeenCalledWith(mockDestination, [mockPlayer]);
        });

        it('should find a path when valid path exists', () => {
            // Arrange
            const params: ShortestPathParams = {
                terrain: mockTerrain,
                objects: mockObjects,
                start: mockStart,
                destination: mockDestination,
                player: mockPlayer,
            };

            pathAnalyzer.isSamePosition.mockReturnValue(false);
            pathAnalyzer.isPositionOccupiedByPlayer.mockReturnValue(false);
            pathAnalyzer.createObjectMap.mockReturnValue(new Map());

            pathAnalyzer.getPositionKey.mockImplementation((pos) => `${pos.row},${pos.col}`);
            pathAnalyzer.isValidPositionForPath.mockReturnValue(true);
            pathAnalyzer.calculateMovementCost.mockReturnValue(1);
            pathAnalyzer.getTileCost.mockReturnValue(1);

            // Mock Dijkstra algorithm internals for a successful path finding
            const runDijkstraSpy = jest.spyOn(service as any, 'runDijkstra');
            runDijkstraSpy.mockImplementation((pathParams: any) => {
                // Simulate successful path finding by setting up the previousPosition map
                const key1 = '1,1';
                const key2 = '2,2';
                pathParams.pathfindingData.previousPosition.set(key1, mockStart);
                pathParams.pathfindingData.previousPosition.set(key2, { row: 1, col: 1 });
                return true;
            });

            // Act
            const result = service.findShortestPath(params);

            // Assert
            expect(result.path.length).toBeGreaterThan(0);
            expect(result.cost).toBeGreaterThan(0);
            expect(pathAnalyzer.createObjectMap).toHaveBeenCalledWith(mockObjects);
            expect(runDijkstraSpy).toHaveBeenCalledWith(
                expect.objectContaining({
                    player: mockPlayer,
                }),
            );
        });

        it('should return empty path and infinite cost when no path is found', () => {
            // Arrange
            const params: ShortestPathParams = {
                terrain: mockTerrain,
                objects: mockObjects,
                start: mockStart,
                destination: mockDestination,
            };

            pathAnalyzer.isSamePosition.mockReturnValue(false);
            pathAnalyzer.isPositionOccupiedByPlayer.mockReturnValue(false);
            pathAnalyzer.createObjectMap.mockReturnValue(new Map());

            // Mock Dijkstra algorithm to fail to find a path
            jest.spyOn(service as any, 'runDijkstra').mockReturnValue(false);

            // Act
            const result = service.findShortestPath(params);

            // Assert
            expect(result).toEqual({ path: [], cost: Infinity });
        });
    });

    describe('calculatePathCost', () => {
        it('should accurately calculate path cost', () => {
            // Arrange
            const path: GridCoordinate[] = [
                { row: 0, col: 0 },
                { row: 0, col: 1 },
                { row: 1, col: 1 },
                { row: 2, col: 2 },
            ];

            pathAnalyzer.calculateMovementCost.mockReturnValue(1);

            // Act
            const cost = (service as any).calculatePathCost(path, mockTerrain);

            // Assert
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(cost).toBe(3); // 3 steps after the start position, each with cost 1
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(pathAnalyzer.calculateMovementCost).toHaveBeenCalledTimes(3);
        });

        it('should return 0 for single-point path', () => {
            // Arrange
            const path: GridCoordinate[] = [{ row: 0, col: 0 }];

            // Act
            const cost = (service as any).calculatePathCost(path, mockTerrain);

            // Assert
            expect(cost).toBe(0);
            expect(pathAnalyzer.calculateMovementCost).not.toHaveBeenCalled();
        });

        it('should pass player to calculateMovementCost when provided', () => {
            // Arrange
            const path: GridCoordinate[] = [
                { row: 0, col: 0 },
                { row: 0, col: 1 },
            ];

            pathAnalyzer.calculateMovementCost.mockReturnValue(2);

            // Act
            const cost = (service as any).calculatePathCost(path, mockTerrain, mockPlayer);

            // Assert
            expect(cost).toBe(2);
            expect(pathAnalyzer.calculateMovementCost).toHaveBeenCalledWith(path[1], mockTerrain, mockPlayer);
        });
    });

    describe('runDijkstra', () => {
        it('should find a path when destination is reachable', () => {
            // Arrange
            const startKey = '0,0';
            const destKey = '2,2';

            const mockPathfindingData: PathfindingData = {
                visitedPositions: new Set<string>(),
                costToReach: new Map<string, number>([[startKey, 0]]),
                previousPosition: new Map<string, GridCoordinate>(),
                queue: [{ pos: mockStart, cost: 0 }],
            };

            const terrainContext: TerrainContext = {
                terrain: mockTerrain,
                objects: mockObjects,
                objectMap: new Map(),
            };

            pathAnalyzer.getPositionKey
                .mockReturnValueOnce(startKey) // For current position
                .mockReturnValueOnce(destKey); // For destination check

            pathAnalyzer.isSamePosition.mockReturnValue(true); // Destination reached

            // Act
            const result = (service as any).runDijkstra({
                start: mockStart,
                destination: mockDestination,
                terrainContext,
                pathfindingData: mockPathfindingData,
            });

            // Assert
            expect(result).toBe(true);
            expect(pathAnalyzer.isSamePosition).toHaveBeenCalledWith(expect.any(Object), mockDestination);
        });

        it('should continue exploring when current position is not the destination', () => {
            // Arrange
            const startKey = '0,0';
            const currentKey = '1,1';
            const neighborKey = '1,2';

            const mockPathfindingData: PathfindingData = {
                visitedPositions: new Set<string>(),
                costToReach: new Map<string, number>([[startKey, 0]]),
                previousPosition: new Map<string, GridCoordinate>(),
                queue: [
                    { pos: { row: 1, col: 1 }, cost: 1 },
                    { pos: { row: 2, col: 2 }, cost: 2 }, // Add destination to queue
                ],
            };

            const terrainContext: TerrainContext = {
                terrain: mockTerrain,
                objects: mockObjects,
                objectMap: new Map(),
            };

            pathAnalyzer.getPositionKey
                .mockReturnValueOnce(currentKey) // For current position
                .mockReturnValueOnce(currentKey) // For shouldSkipPosition
                .mockReturnValueOnce(neighborKey) // For exploreNeighbors
                .mockReturnValueOnce('2,2'); // For next iteration position

            pathAnalyzer.isSamePosition
                .mockReturnValueOnce(false) // Not destination yet
                .mockReturnValueOnce(true); // Next iteration reaches destination

            // Mock exploreNeighbors behavior
            jest.spyOn(service as any, 'exploreNeighbors').mockImplementation(() => {
                // This is mocked to avoid complexity
            });

            // Act
            const result = (service as any).runDijkstra({
                start: mockStart,
                destination: mockDestination,
                terrainContext,
                pathfindingData: mockPathfindingData,
            });

            // Assert
            expect(result).toBe(true);
            expect(pathAnalyzer.isSamePosition).toHaveBeenCalledWith(expect.any(Object), mockDestination);
        });

        it('should return false when no path is found (queue exhausted)', () => {
            // Arrange
            const mockPathfindingData: PathfindingData = {
                visitedPositions: new Set<string>(),
                costToReach: new Map<string, number>(),
                previousPosition: new Map<string, GridCoordinate>(),
                queue: [], // Empty queue
            };

            const terrainContext: TerrainContext = {
                terrain: mockTerrain,
                objects: mockObjects,
                objectMap: new Map(),
            };

            // Act
            const result = (service as any).runDijkstra({
                start: mockStart,
                destination: mockDestination,
                terrainContext,
                pathfindingData: mockPathfindingData,
            });

            // Assert
            expect(result).toBe(false);
        });

        it('should skip processing when shouldSkipPosition returns true', () => {
            // Arrange
            const startPosition: GridCoordinate = { row: 0, col: 0 };
            const startPositionKey = '0,0';
            const visitedPosition: GridCoordinate = { row: 1, col: 1 };
            const visitedPositionKey = '1,1';

            // Create a pathfinding data object with a queue containing only one position
            // that should be skipped by the continue statement
            const pathfindingDataWithSkippablePosition: PathfindingData = {
                visitedPositions: new Set<string>([visitedPositionKey]), // Position is already visited
                costToReach: new Map<string, number>([[startPositionKey, 0]]),
                previousPosition: new Map<string, GridCoordinate>(),
                queue: [{ pos: visitedPosition, cost: 1 }], // This position will trigger the continue statement
            };

            const terrainContext: TerrainContext = {
                terrain: mockTerrain,
                objects: mockObjects,
                objectMap: new Map(),
            };

            // Mock getPositionKey to return our visitedPositionKey
            pathAnalyzer.getPositionKey.mockReturnValue(visitedPositionKey);

            // Override the shouldSkipPosition method to force true
            const originalShouldSkipPosition = service['shouldSkipPosition'];
            try {
                service['shouldSkipPosition'] = jest.fn().mockReturnValue(true);
                pathAnalyzer.isSamePosition.mockClear();

                // Act
                const result = (service as any).runDijkstra({
                    start: startPosition,
                    destination: mockDestination,
                    terrainContext,
                    pathfindingData: pathfindingDataWithSkippablePosition,
                });

                // Assert
                expect(result).toBe(false); // No path found since we skip the only item in the queue
                expect(service['shouldSkipPosition']).toHaveBeenCalled();
                expect(pathAnalyzer.isSamePosition).not.toHaveBeenCalled(); // Should not be called due to continue
            } finally {
                // Restore original method
                service['shouldSkipPosition'] = originalShouldSkipPosition;
            }
        });

        it('should handle case when current position is undefined in queue.shift()', () => {
            // Arrange
            const mockPathfindingData: PathfindingData = {
                visitedPositions: new Set<string>(),
                costToReach: new Map<string, number>(),
                previousPosition: new Map<string, GridCoordinate>(),
                queue: [null as any], // This will cause the continue condition to execute
            };

            const terrainContext: TerrainContext = {
                terrain: mockTerrain,
                objects: mockObjects,
                objectMap: new Map(),
            };

            // Act
            const result = (service as any).runDijkstra({
                start: mockStart,
                destination: mockDestination,
                terrainContext,
                pathfindingData: mockPathfindingData,
            });

            // Assert
            expect(result).toBe(false);
        });

        it('should sort the queue by cost', () => {
            // Arrange
            const mockPathfindingData: PathfindingData = {
                visitedPositions: new Set<string>(),
                costToReach: new Map<string, number>(),
                previousPosition: new Map<string, GridCoordinate>(),
                queue: [
                    { pos: { row: 1, col: 1 }, cost: 3 }, // Higher cost first
                    { pos: { row: 0, col: 0 }, cost: 1 }, // Lower cost
                ],
            };

            const terrainContext: TerrainContext = {
                terrain: mockTerrain,
                objects: mockObjects,
                objectMap: new Map(),
            };

            // Mock to end after first item processing
            pathAnalyzer.getPositionKey.mockReturnValueOnce('0,0');
            pathAnalyzer.isSamePosition.mockReturnValueOnce(true);

            // Act
            const result = (service as any).runDijkstra({
                start: mockStart,
                destination: mockDestination,
                terrainContext,
                pathfindingData: mockPathfindingData,
            });

            // Assert
            expect(result).toBe(true);
            // Check that the queue was sorted and the first position taken was the one with cost 1
            expect(pathAnalyzer.isSamePosition).toHaveBeenCalledWith({ row: 0, col: 0 }, mockDestination);
        });

        it('should handle when destination is reached immediately', () => {
            // Arrange
            const startKey = '0,0';

            const mockPathfindingData: PathfindingData = {
                visitedPositions: new Set<string>(),
                costToReach: new Map<string, number>([[startKey, 0]]),
                previousPosition: new Map<string, GridCoordinate>(),
                queue: [{ pos: mockStart, cost: 0 }],
            };

            const terrainContext: TerrainContext = {
                terrain: mockTerrain,
                objects: mockObjects,
                objectMap: new Map(),
            };

            pathAnalyzer.getPositionKey.mockReturnValue(startKey);
            pathAnalyzer.isSamePosition.mockReturnValue(true); // Start is already destination

            // Act
            const result = (service as any).runDijkstra({
                start: mockStart,
                destination: mockStart, // Same as start
                terrainContext,
                pathfindingData: mockPathfindingData,
            });

            // Assert
            expect(result).toBe(true);
            expect(pathAnalyzer.isSamePosition).toHaveBeenCalledWith(mockStart, mockStart);
        });

        it('should process a visited position if it is the start position', () => {
            // Arrange
            const startPos = { row: 0, col: 0 };
            const startKey = '0,0';
            const destPos = { row: 1, col: 1 };

            // Create a pathfinding data object where the start position is already visited
            const mockPathfindingData: PathfindingData = {
                visitedPositions: new Set<string>([startKey]), // Start position is already visited
                costToReach: new Map<string, number>([[startKey, 0]]),
                previousPosition: new Map<string, GridCoordinate>(),
                queue: [
                    { pos: startPos, cost: 0 }, // Add the start position to the queue
                ],
            };

            const terrainContext: TerrainContext = {
                terrain: mockTerrain,
                objects: mockObjects,
                objectMap: new Map(),
            };

            // Override shouldSkipPosition to verify it's being called with the right params
            const originalShouldSkipPosition = service['shouldSkipPosition'];
            service['shouldSkipPosition'] = jest.fn((...args) => {
                // Check if the current key is the start key
                if (args[0] === startKey && args[1] === startKey) {
                    return false; // Don't skip the start position
                }
                return true; // Skip other positions
            });

            // Make isSamePosition return the expected values for our test
            pathAnalyzer.getPositionKey.mockReturnValue(startKey);
            pathAnalyzer.isSamePosition.mockImplementation((pos1, pos2) => {
                // Check if we're comparing with the destination
                if (pos2 === destPos) {
                    return true; // Yes, we've reached the destination
                }
                return false; // Otherwise, not the same position
            });

            // Act
            const result = (service as any).runDijkstra({
                start: startPos,
                destination: destPos,
                terrainContext,
                pathfindingData: mockPathfindingData,
            });

            // Assert
            expect(result).toBe(true); // Should find a path
            expect(service['shouldSkipPosition']).toHaveBeenCalledWith(startKey, startKey, mockPathfindingData.visitedPositions);

            // Restore the original method
            service['shouldSkipPosition'] = originalShouldSkipPosition;
        });

        it('should test the specific branch where shouldSkipPosition returns true', () => {
            // Arrange
            const visitedKey = '1,1';
            const startKey = '0,0';
            const visitedPosition = { row: 1, col: 1 };

            const mockPathfindingData: PathfindingData = {
                visitedPositions: new Set<string>([visitedKey]),
                costToReach: new Map<string, number>([
                    [startKey, 0],
                    [visitedKey, 1],
                ]),
                previousPosition: new Map<string, GridCoordinate>(),
                queue: [{ pos: visitedPosition, cost: 1 }],
            };

            const terrainContext: TerrainContext = {
                terrain: mockTerrain,
                objects: mockObjects,
                objectMap: new Map(),
            };

            // Create a mock for shouldSkipPosition that will return true
            const shouldSkipPositionSpy = jest.spyOn(service as any, 'shouldSkipPosition');
            shouldSkipPositionSpy.mockReturnValue(true);

            // Mock for getPositionKey to return our test key
            pathAnalyzer.getPositionKey.mockReturnValue(visitedKey);

            // Create a spy for exploreNeighbors to ensure it's not called
            const exploreNeighborsSpy = jest.spyOn(service as any, 'exploreNeighbors');

            // Act
            const result = (service as any).runDijkstra({
                start: { row: 0, col: 0 },
                destination: { row: 2, col: 2 },
                terrainContext,
                pathfindingData: mockPathfindingData,
            });

            // Assert
            expect(result).toBe(false); // No path found because all positions were skipped
            expect(shouldSkipPositionSpy).toHaveBeenCalledWith(visitedKey, visitedKey, mockPathfindingData.visitedPositions);
            expect(exploreNeighborsSpy).not.toHaveBeenCalled(); // Verify we skipped the position

            // Clean up spies
            shouldSkipPositionSpy.mockRestore();
            exploreNeighborsSpy.mockRestore();
        });

        it('should skip a position that is already visited in runDijkstra', () => {
            // Arrange
            const startPos = { row: 0, col: 0 };
            const destPos = { row: 2, col: 2 };
            const visitedPos = { row: 1, col: 1 };

            // Create keys that will be used in the test
            const startPosKey = '0,0';
            const visitedKey = '1,1';

            // Set up a basic pathfinding data structure with a queue containing a visited position
            const pathfindingData: PathfindingData = {
                visitedPositions: new Set<string>([visitedKey]), // Position 1,1 is already visited
                costToReach: new Map<string, number>([[startPosKey, 0]]),
                previousPosition: new Map<string, GridCoordinate>(),
                queue: [{ pos: visitedPos, cost: 1 }], // Add the visited position to the queue
            };

            const terrainContext: TerrainContext = {
                terrain: mockTerrain,
                objects: mockObjects,
                objectMap: new Map(),
            };

            // Set up mocks for the method calls
            pathAnalyzer.getPositionKey
                .mockReturnValueOnce(visitedKey) // First call for current position key
                .mockReturnValueOnce(startPosKey); // Second call for start position key

            jest.spyOn(service as any, 'shouldSkipPosition').mockImplementation((currentKey, startKey, visitedPositions) => {
                // Return true (skip) when current position is the visited position
                return currentKey === visitedKey && currentKey !== startKey && (visitedPositions as Set<string>).has(visitedKey);
            });

            // Act
            const result = (service as any).runDijkstra({
                start: startPos,
                destination: destPos,
                terrainContext,
                pathfindingData,
            });

            // Assert
            expect(result).toBe(false);
            expect(pathAnalyzer.getPositionKey).toHaveBeenCalledWith(visitedPos);
            // Verify the if statement with shouldSkipPosition was executed
            expect(service['shouldSkipPosition']).toHaveBeenCalled();
        });
    });

    describe('exploreNeighbors', () => {
        it('should add valid neighbors to the queue', () => {
            // Arrange
            const currentPos: GridCoordinate = { row: 1, col: 1 };
            const currentCost = 1;
            const directions = [
                { row: 0, col: 1 }, // right
                { row: 1, col: 0 }, // down
            ];

            const terrainContext: TerrainContext = {
                terrain: mockTerrain,
                objects: mockObjects,
                objectMap: new Map(),
            };

            const pathfindingData: PathfindingData = {
                visitedPositions: new Set<string>(['1,1']),
                costToReach: new Map<string, number>([['1,1', currentCost]]),
                previousPosition: new Map<string, GridCoordinate>(),
                queue: [],
            };

            // Mock the path analyzer methods
            pathAnalyzer.getPositionKey.mockImplementation((pos) => `${pos.row},${pos.col}`);
            pathAnalyzer.isValidPositionForPath.mockReturnValue(true);
            pathAnalyzer.getTileCost.mockReturnValue(1);

            // Act
            (service as any).exploreNeighbors({
                currentPos,
                currentCost,
                directions,
                terrainContext,
                pathfindingData,
            });

            // Assert
            expect(pathAnalyzer.isValidPositionForPath).toHaveBeenCalledTimes(2);
            expect(pathfindingData.costToReach.get('1,2')).toBe(2);
            expect(pathfindingData.costToReach.get('2,1')).toBe(2);
            expect(pathfindingData.previousPosition.get('1,2')).toEqual(currentPos);
            expect(pathfindingData.previousPosition.get('2,1')).toEqual(currentPos);
            expect(pathfindingData.queue.length).toBe(2);
        });

        it('should skip neighbors that are already visited', () => {
            // Arrange
            const currentPos: GridCoordinate = { row: 1, col: 1 };
            const currentCost = 1;
            const directions = [
                { row: 0, col: 1 }, // right
            ];

            const terrainContext: TerrainContext = {
                terrain: mockTerrain,
                objects: mockObjects,
                objectMap: new Map(),
            };

            const pathfindingData: PathfindingData = {
                visitedPositions: new Set<string>(['1,1', '1,2']), // '1,2' already visited
                costToReach: new Map<string, number>([['1,1', 1]]),
                previousPosition: new Map<string, GridCoordinate>(),
                queue: [],
            };

            pathAnalyzer.getPositionKey.mockReturnValue('1,2');

            // Act
            (service as any).exploreNeighbors({
                currentPos,
                currentCost,
                directions,
                terrainContext,
                pathfindingData,
            });

            // Assert
            expect(pathAnalyzer.isValidPositionForPath).not.toHaveBeenCalled();
            expect(pathfindingData.queue.length).toBe(0);
        });

        it('should skip neighbors that are invalid positions', () => {
            // Arrange
            const currentPos: GridCoordinate = { row: 1, col: 1 };
            const currentCost = 1;
            const directions = [
                { row: 0, col: 1 }, // right
            ];

            const terrainContext: TerrainContext = {
                terrain: mockTerrain,
                objects: mockObjects,
                objectMap: new Map(),
            };

            const pathfindingData: PathfindingData = {
                visitedPositions: new Set<string>(['1,1']),
                costToReach: new Map<string, number>([['1,1', 1]]),
                previousPosition: new Map<string, GridCoordinate>(),
                queue: [],
            };

            pathAnalyzer.getPositionKey.mockReturnValue('1,2');
            pathAnalyzer.isValidPositionForPath.mockReturnValue(false); // Not a valid position

            // Act
            (service as any).exploreNeighbors({
                currentPos,
                currentCost,
                directions,
                terrainContext,
                pathfindingData,
            });

            // Assert
            expect(pathAnalyzer.isValidPositionForPath).toHaveBeenCalledTimes(1);
            expect(pathAnalyzer.getTileCost).not.toHaveBeenCalled();
            expect(pathfindingData.queue.length).toBe(0);
        });

        it('should update path if a shorter path is found', () => {
            // Arrange
            const currentPos: GridCoordinate = { row: 1, col: 1 };
            const currentCost = 1;
            const directions = [
                { row: 0, col: 1 }, // right
            ];

            const nextKey = '1,2';

            const terrainContext: TerrainContext = {
                terrain: mockTerrain,
                objects: mockObjects,
                objectMap: new Map(),
            };

            const pathfindingData: PathfindingData = {
                visitedPositions: new Set<string>(['1,1']),
                costToReach: new Map<string, number>([
                    ['1,1', 1],
                    // eslint-disable-next-line @typescript-eslint/no-magic-numbers
                    [nextKey, 5], // Existing cost is 5, new path will be shorter
                ]),
                previousPosition: new Map<string, GridCoordinate>(),
                queue: [],
            };

            pathAnalyzer.getPositionKey.mockReturnValue(nextKey);
            pathAnalyzer.isValidPositionForPath.mockReturnValue(true);
            pathAnalyzer.getTileCost.mockReturnValue(1);

            // Act
            (service as any).exploreNeighbors({
                currentPos,
                currentCost,
                directions,
                terrainContext,
                pathfindingData,
            });

            // Assert
            expect(pathfindingData.costToReach.get(nextKey)).toBe(2); // Updated to shorter path
            expect(pathfindingData.previousPosition.get(nextKey)).toEqual(currentPos);
            expect(pathfindingData.queue.length).toBe(1);
        });

        it('should handle when terrain tile is null', () => {
            // Arrange
            const currentPos: GridCoordinate = { row: 1, col: 1 };
            const currentCost = 1;
            const directions = [
                { row: -10, col: 0 }, // Far outside terrain bounds
            ];

            const terrainContext: TerrainContext = {
                terrain: mockTerrain, // 3x3 terrain array
                objects: mockObjects,
                objectMap: new Map(),
            };

            const pathfindingData: PathfindingData = {
                visitedPositions: new Set<string>(['1,1']),
                costToReach: new Map<string, number>([['1,1', 1]]),
                previousPosition: new Map<string, GridCoordinate>(),
                queue: [],
            };

            // Mock the path analyzer methods
            pathAnalyzer.getPositionKey.mockReturnValue('-9,1'); // Key for position outside bounds
            pathAnalyzer.isValidPositionForPath.mockReturnValue(true);

            // Act
            (service as any).exploreNeighbors({
                currentPos,
                currentCost,
                directions,
                terrainContext,
                pathfindingData,
            });

            // Assert
            expect(pathfindingData.queue.length).toBe(0); // No items added to queue
        });

        it('should handle when terrain row is undefined', () => {
            // Arrange
            const currentPos: GridCoordinate = { row: 1, col: 1 };
            const currentCost = 1;
            const directions = [
                { row: 5, col: 0 }, // This creates a next position outside terrain bounds
            ];

            const terrainContext: TerrainContext = {
                terrain: mockTerrain,
                objects: mockObjects,
                objectMap: new Map(),
            };

            const pathfindingData: PathfindingData = {
                visitedPositions: new Set<string>(),
                costToReach: new Map<string, number>([['1,1', 1]]),
                previousPosition: new Map<string, GridCoordinate>(),
                queue: [],
            };

            // Mock the path analyzer methods
            pathAnalyzer.getPositionKey.mockReturnValue('6,1'); // Key for position outside bounds
            pathAnalyzer.isValidPositionForPath.mockReturnValue(true); // Let the position pass validation

            // Act
            (service as any).exploreNeighbors({
                currentPos,
                currentCost,
                directions,
                terrainContext,
                pathfindingData,
            });

            // Assert
            expect(pathfindingData.queue.length).toBe(0); // No items should be added to queue
        });

        it('should update path with tile that has specific cost', () => {
            // Arrange
            const currentPos: GridCoordinate = { row: 1, col: 1 };
            const currentCost = 1;
            const directions = [
                { row: 0, col: 1 }, // right
            ];

            const nextKey = '1,2';
            const nextPos = { row: 1, col: 2 };

            const terrainContext: TerrainContext = {
                terrain: mockTerrain,
                objects: mockObjects,
                objectMap: new Map(),
            };

            const pathfindingData: PathfindingData = {
                visitedPositions: new Set<string>(['1,1']),
                costToReach: new Map<string, number>([['1,1', 1]]),
                previousPosition: new Map<string, GridCoordinate>(),
                queue: [],
            };

            pathAnalyzer.getPositionKey.mockReturnValue(nextKey);
            pathAnalyzer.isValidPositionForPath.mockReturnValue(true);

            // Return a specific tile cost higher than 1
            const specialTileCost = 3;
            pathAnalyzer.getTileCost.mockReturnValue(specialTileCost);

            // Act
            (service as any).exploreNeighbors({
                currentPos,
                currentCost,
                directions,
                terrainContext,
                pathfindingData,
            });

            // Assert
            expect(pathfindingData.costToReach.get(nextKey)).toBe(currentCost + specialTileCost); // 1 + 3 = 4
            expect(pathfindingData.previousPosition.get(nextKey)).toEqual(currentPos);
            expect(pathfindingData.queue.length).toBe(1);
            expect(pathfindingData.queue[0]).toEqual({ pos: nextPos, cost: currentCost + specialTileCost });
        });

        it('should handle case when new path is cheaper than existing path', () => {
            // Arrange
            const currentPos: GridCoordinate = { row: 1, col: 1 };
            const currentCost = 1;
            const directions = [
                { row: 0, col: 1 }, // right
            ];

            const nextKey = '1,2';
            const nextPos = { row: 1, col: 2 };

            const terrainContext: TerrainContext = {
                terrain: mockTerrain,
                objects: mockObjects,
                objectMap: new Map(),
            };

            const existingCost = 5; // Higher cost already in the map
            const newTileCost = 2; // This will make total cost = 3 (1+2), which is less than 5

            const pathfindingData: PathfindingData = {
                visitedPositions: new Set<string>(['1,1']),
                costToReach: new Map<string, number>([
                    ['1,1', 1],
                    [nextKey, existingCost], // Pre-existing cost for the position
                ]),
                previousPosition: new Map<string, GridCoordinate>([
                    [nextKey, { row: 2, col: 2 }], // Pre-existing path
                ]),
                queue: [],
            };

            pathAnalyzer.getPositionKey.mockReturnValue(nextKey);
            pathAnalyzer.isValidPositionForPath.mockReturnValue(true);
            pathAnalyzer.getTileCost.mockReturnValue(newTileCost);

            // Act
            (service as any).exploreNeighbors({
                currentPos,
                currentCost,
                directions,
                terrainContext,
                pathfindingData,
            });

            // Assert
            expect(pathfindingData.costToReach.get(nextKey)).toBe(currentCost + newTileCost); // 1 + 2 = 3
            expect(pathfindingData.previousPosition.get(nextKey)).toEqual(currentPos); // Path updated
            expect(pathfindingData.queue.length).toBe(1);
            expect(pathfindingData.queue[0]).toEqual({ pos: nextPos, cost: currentCost + newTileCost });
        });

        it('should not update the path when existing path is cheaper', () => {
            // Arrange
            const currentPos: GridCoordinate = { row: 1, col: 1 };
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            const currentCost = 3; // Higher start cost
            const directions = [
                { row: 0, col: 1 }, // right
            ];

            const nextKey = '1,2';
            const existingPreviousPosition = { row: 0, col: 2 }; // Different previous position

            const terrainContext: TerrainContext = {
                terrain: mockTerrain,
                objects: mockObjects,
                objectMap: new Map(),
            };

            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            const existingCost = 2; // Lower cost already in the map
            const newTileCost = 1; // This will make total cost = 4 (3+1), which is more than 2

            const pathfindingData: PathfindingData = {
                visitedPositions: new Set<string>(['1,1']),
                costToReach: new Map<string, number>([
                    ['1,1', currentCost],
                    [nextKey, existingCost], // Pre-existing cost for the position
                ]),
                previousPosition: new Map<string, GridCoordinate>([
                    [nextKey, existingPreviousPosition], // Pre-existing path
                ]),
                queue: [],
            };

            pathAnalyzer.getPositionKey.mockReturnValue(nextKey);
            pathAnalyzer.isValidPositionForPath.mockReturnValue(true);
            pathAnalyzer.getTileCost.mockReturnValue(newTileCost);

            // Act
            (service as any).exploreNeighbors({
                currentPos,
                currentCost,
                directions,
                terrainContext,
                pathfindingData,
            });

            // Assert
            expect(pathfindingData.costToReach.get(nextKey)).toBe(existingCost); // Cost should not change
            expect(pathfindingData.previousPosition.get(nextKey)).toEqual(existingPreviousPosition); // Path should not change
            expect(pathfindingData.queue.length).toBe(0); // Queue should remain empty
        });

        it('should handle undefined existingCost', () => {
            // Arrange
            const currentPos: GridCoordinate = { row: 1, col: 1 };
            const currentCost = 1;
            const directions = [
                { row: 0, col: 1 }, // right
            ];

            const nextKey = '1,2';
            const nextPos = { row: 1, col: 2 };

            const terrainContext: TerrainContext = {
                terrain: mockTerrain,
                objects: mockObjects,
                objectMap: new Map(),
            };

            // Create a mock Map that will return undefined for the key we're testing
            const mockCostToReach = new Map<string, number>();
            mockCostToReach.set('1,1', 1);
            mockCostToReach.get = jest.fn().mockImplementation((key) => {
                if (key === nextKey) {
                    return undefined; // Specifically return undefined to test that branch
                }
                return 1; // Default for other keys
            });

            const pathfindingData: PathfindingData = {
                visitedPositions: new Set<string>(['1,1']),
                costToReach: mockCostToReach as any,
                previousPosition: new Map<string, GridCoordinate>(),
                queue: [],
            };

            pathAnalyzer.getPositionKey.mockReturnValue(nextKey);
            pathAnalyzer.isValidPositionForPath.mockReturnValue(true);
            pathAnalyzer.getTileCost.mockReturnValue(1);

            // Act
            (service as any).exploreNeighbors({
                currentPos,
                currentCost,
                directions,
                terrainContext,
                pathfindingData,
            });

            // Assert
            expect(mockCostToReach.get).toHaveBeenCalledWith(nextKey); // Verify the branch was taken
            expect(pathfindingData.queue.length).toBe(1);
            expect(pathfindingData.queue[0]).toEqual({ pos: nextPos, cost: 2 }); // 1 + 1 = 2
        });

        it('should handle direct condition at line 201 with no existing cost', () => {
            // Arrange
            const currentPos: GridCoordinate = { row: 1, col: 1 };
            const currentCost = 1;
            const directions = [
                { row: 0, col: 1 }, // right
            ];
            const nextPos: GridCoordinate = { row: 1, col: 2 };
            const nextKey = '1,2';
            const tileCost = 1;
            const totalCost = currentCost + tileCost;

            // Directly access the internal method and call with the minimum needed params
            const exploreNeighbors = service['exploreNeighbors'].bind(service);

            // Create a minimal context with exactly what we need
            const terrainContext = {
                terrain: [[null], [null, null, { type: 'grass' }]],
                objects: [],
                objectMap: new Map(),
            };

            const pathfindingData = {
                visitedPositions: new Set<string>(),
                costToReach: new Map<string, number>(),
                previousPosition: new Map<string, GridCoordinate>(),
                queue: [],
            };

            // Mock the necessary path analyzer methods with minimal implementation
            pathAnalyzer.getPositionKey.mockReturnValue(nextKey);
            pathAnalyzer.isValidPositionForPath.mockReturnValue(true);
            pathAnalyzer.getTileCost.mockReturnValue(tileCost);

            // Act - we'll call the method directly with only what's needed
            const params = {
                currentPos,
                currentCost,
                directions,
                terrainContext,
                pathfindingData,
            };

            // Execute the method
            exploreNeighbors(params);

            // Assert - focus on line 201
            expect(pathfindingData.costToReach.get(nextKey)).toBe(totalCost);
            expect(pathfindingData.previousPosition.get(nextKey)).toEqual(currentPos);
            expect(pathfindingData.queue).toContainEqual({ pos: nextPos, cost: totalCost });
        });
    });

    describe('addToQueue', () => {
        it('should add item to queue', () => {
            // Arrange
            const item = { pos: { row: 1, col: 2 }, cost: 2 };
            const pathfindingData: PathfindingData = {
                visitedPositions: new Set<string>(),
                costToReach: new Map<string, number>(),
                previousPosition: new Map<string, GridCoordinate>(),
                queue: [],
            };

            // Act
            (service as any).addToQueue(item, pathfindingData);

            // Assert
            expect(pathfindingData.queue).toContain(item);
            expect(pathfindingData.queue.length).toBe(1);
        });
    });

    describe('reconstructPath', () => {
        it('should reconstruct path from start to destination', () => {
            // Arrange
            const start: GridCoordinate = { row: 0, col: 0 };
            const mid: GridCoordinate = { row: 1, col: 1 };
            const destination: GridCoordinate = { row: 2, col: 2 };

            const previousPosition = new Map<string, GridCoordinate>();
            previousPosition.set('1,1', start);
            previousPosition.set('2,2', mid);

            pathAnalyzer.getPositionKey
                .mockReturnValueOnce('2,2') // First key in the loop (destination)
                .mockReturnValueOnce('1,1'); // Second key in the loop (mid)

            pathAnalyzer.isSamePosition
                .mockReturnValueOnce(false) // First check: destination != start
                .mockReturnValueOnce(false) // Second check: mid != start
                .mockReturnValueOnce(true); // Third check: start == start

            // Act
            const path = (service as any).reconstructPath({
                start,
                destination,
                previousPosition,
            });

            // Assert
            expect(path).toEqual([start, mid, destination]);
            expect(pathAnalyzer.getPositionKey).toHaveBeenCalledTimes(2);
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(pathAnalyzer.isSamePosition).toHaveBeenCalledTimes(3);
        });

        it('should handle case when path is broken', () => {
            // Arrange
            const start: GridCoordinate = { row: 0, col: 0 };
            const destination: GridCoordinate = { row: 2, col: 2 };

            const previousPosition = new Map<string, GridCoordinate>();
            // No mapping for destination in previousPosition

            pathAnalyzer.getPositionKey.mockReturnValue('2,2');
            pathAnalyzer.isSamePosition.mockReturnValue(false);

            // Act
            const path = (service as any).reconstructPath({
                start,
                destination,
                previousPosition,
            });

            // Assert
            expect(path).toEqual([destination]); // Only destination in path since no previous positions were found
            expect(pathAnalyzer.getPositionKey).toHaveBeenCalledTimes(1);
            expect(pathAnalyzer.isSamePosition).toHaveBeenCalledTimes(1);
        });
    });

    describe('shouldSkipPosition', () => {
        it('should return true when position is visited and not the start position', () => {
            // Arrange
            const currentKey = 'current';
            const startKey = 'start';
            const visitedPositions = new Set<string>(['current']);

            // Act
            const result = (service as any).shouldSkipPosition(currentKey, startKey, visitedPositions);

            // Assert
            expect(result).toBe(true);
        });

        it('should return false when position is the start position, even if visited', () => {
            // Arrange
            const currentKey = 'start';
            const startKey = 'start';
            const visitedPositions = new Set<string>(['start']);

            // Act
            const result = (service as any).shouldSkipPosition(currentKey, startKey, visitedPositions);

            // Assert
            expect(result).toBe(false);
        });

        it('should return false when position is not visited', () => {
            // Arrange
            const currentKey = 'current';
            const startKey = 'start';
            const visitedPositions = new Set<string>(['other']);

            // Act
            const result = (service as any).shouldSkipPosition(currentKey, startKey, visitedPositions);

            // Assert
            expect(result).toBe(false);
        });
    });

    describe('getDirections', () => {
        it('should return the four cardinal directions', () => {
            // Act
            const directions = (service as any).getDirections();

            // Assert
            expect(directions).toEqual([
                { row: -1, col: 0 }, // Up
                { row: 0, col: 1 }, // Right
                { row: 1, col: 0 }, // Down
                { row: 0, col: -1 }, // Left
            ]);
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            expect(directions.length).toBe(4);
        });
    });

    describe('isPathValid', () => {
        it('should return true when start and destination are the same', () => {
            // Arrange
            const params = {
                start: mockStart,
                destination: mockStart,
                terrain: mockTerrain,
                objects: mockObjects,
                otherPlayers: [],
            };

            pathAnalyzer.isSamePosition.mockReturnValue(true);

            // Act
            const result = (service as any).isPathValid(params);

            // Assert
            expect(result).toBe(true);
            expect(pathAnalyzer.isSamePosition).toHaveBeenCalledWith(mockStart, mockStart);
        });

        it('should return false when destination is occupied by a player', () => {
            // Arrange
            const params = {
                start: mockStart,
                destination: mockDestination,
                terrain: mockTerrain,
                objects: mockObjects,
                otherPlayers: [mockPlayer],
            };

            pathAnalyzer.isSamePosition.mockReturnValue(false);
            pathAnalyzer.isPositionOccupiedByPlayer.mockReturnValue(true);

            // Act
            const result = (service as any).isPathValid(params);

            // Assert
            expect(result).toBe(false);
            expect(pathAnalyzer.isSamePosition).toHaveBeenCalledWith(mockStart, mockDestination);
            expect(pathAnalyzer.isPositionOccupiedByPlayer).toHaveBeenCalledWith(mockDestination, [mockPlayer]);
        });

        it('should return true when path is valid', () => {
            // Arrange
            const params = {
                start: mockStart,
                destination: mockDestination,
                terrain: mockTerrain,
                objects: mockObjects,
                otherPlayers: [],
            };

            pathAnalyzer.isSamePosition.mockReturnValue(false);
            pathAnalyzer.isPositionOccupiedByPlayer.mockReturnValue(false);

            // Act
            const result = (service as any).isPathValid(params);

            // Assert
            expect(result).toBe(true);
            expect(pathAnalyzer.isSamePosition).toHaveBeenCalledWith(mockStart, mockDestination);
            expect(pathAnalyzer.isPositionOccupiedByPlayer).toHaveBeenCalledWith(mockDestination, []);
        });

        it('should handle null otherPlayers', () => {
            // Arrange
            const params = {
                start: mockStart,
                destination: mockDestination,
                terrain: mockTerrain,
                objects: mockObjects,
                otherPlayers: null,
            };

            pathAnalyzer.isSamePosition.mockReturnValue(false);

            // Act
            const result = (service as any).isPathValid(params);

            // Assert
            expect(result).toBe(true);
            expect(pathAnalyzer.isSamePosition).toHaveBeenCalledWith(mockStart, mockDestination);
            expect(pathAnalyzer.isPositionOccupiedByPlayer).not.toHaveBeenCalled();
        });
    });

    describe('finalizePathResult', () => {
        it('should return empty path and infinite cost when path is not found', () => {
            // Arrange
            const params = {
                found: false,
                start: mockStart,
                destination: mockDestination,
                pathfindingData: {
                    visitedPositions: new Set<string>(),
                    costToReach: new Map<string, number>(),
                    previousPosition: new Map<string, GridCoordinate>(),
                    queue: [],
                },
                terrain: mockTerrain,
            };

            // Act
            const result = (service as any).finalizePathResult(params);

            // Assert
            expect(result).toEqual({ path: [], cost: Infinity });
        });

        it('should reconstruct path and calculate cost when path is found', () => {
            // Arrange
            const reconstructedPath = [mockStart, { row: 1, col: 1 }, mockDestination];
            const computedCost = 3;

            const params = {
                found: true,
                start: mockStart,
                destination: mockDestination,
                pathfindingData: {
                    visitedPositions: new Set<string>(),
                    costToReach: new Map<string, number>(),
                    previousPosition: new Map<string, GridCoordinate>(),
                    queue: [],
                },
                terrain: mockTerrain,
                player: mockPlayer,
            };

            // Mock the private methods
            const reconstructPathSpy = jest.spyOn(service as any, 'reconstructPath').mockReturnValue(reconstructedPath);
            const calculatePathCostSpy = jest.spyOn(service as any, 'calculatePathCost').mockReturnValue(computedCost);

            // Act
            const result = (service as any).finalizePathResult(params);

            // Assert
            expect(result).toEqual({ path: reconstructedPath, cost: computedCost });
            expect(reconstructPathSpy).toHaveBeenCalledWith({
                start: mockStart,
                destination: mockDestination,
                previousPosition: params.pathfindingData.previousPosition,
            });
            expect(calculatePathCostSpy).toHaveBeenCalledWith(reconstructedPath, mockTerrain, mockPlayer);
        });
    });

    describe('initializeTerrainContext', () => {
        it('should initialize terrain context with object map', () => {
            // Arrange
            const params = {
                terrain: mockTerrain,
                objects: mockObjects,
            };

            const mockObjectMap = new Map<string, WorldObject>();
            mockObjectMap.set('0,0', mockObjects[0]);

            pathAnalyzer.createObjectMap.mockReturnValue(mockObjectMap);

            // Act
            const result = (service as any).initializeTerrainContext(params);

            // Assert
            expect(result).toEqual({
                terrain: params.terrain,
                objects: params.objects,
                objectMap: mockObjectMap,
            });
            expect(pathAnalyzer.createObjectMap).toHaveBeenCalledWith(mockObjects);
        });
    });

    describe('initializePathfindingData', () => {
        it('should initialize pathfinding data with start position', () => {
            // Arrange
            const params = {
                start: mockStart,
                terrainContext: {
                    terrain: mockTerrain,
                    objects: mockObjects,
                    objectMap: new Map(),
                },
            };

            pathAnalyzer.getPositionKey.mockReturnValue('0,0');

            // Act
            const result = (service as any).initializePathfindingData(params);

            // Assert
            expect(result.visitedPositions).toBeInstanceOf(Set);
            expect(result.costToReach).toBeInstanceOf(Map);
            expect(result.previousPosition).toBeInstanceOf(Map);
            expect(result.queue).toEqual([{ pos: mockStart, cost: 0 }]);
            expect(result.costToReach.get('0,0')).toBe(0);
            expect(pathAnalyzer.getPositionKey).toHaveBeenCalledWith(mockStart);
        });
    });

    describe('integration tests', () => {
        it('should process neighboring positions in exploreNeighbors', () => {
            // Arrange
            const currentPos: GridCoordinate = { row: 1, col: 1 };
            const currentCost = 1;
            const directions = [
                { row: 0, col: 1 }, // right
            ];

            const terrainContext: TerrainContext = {
                terrain: mockTerrain,
                objects: mockObjects,
                objectMap: new Map(),
            };

            const pathfindingData: PathfindingData = {
                visitedPositions: new Set<string>(['1,1']),
                costToReach: new Map<string, number>([['1,1', 1]]),
                previousPosition: new Map<string, GridCoordinate>(),
                queue: [],
            };

            pathAnalyzer.getPositionKey.mockReturnValue('1,2');
            pathAnalyzer.isValidPositionForPath.mockReturnValue(true);
            pathAnalyzer.getTileCost.mockReturnValue(1);

            // Act
            (service as any).exploreNeighbors({
                currentPos,
                currentCost,
                directions,
                terrainContext,
                pathfindingData,
            });

            // Assert
            expect(pathfindingData.queue.length).toBe(1);
            expect(pathfindingData.costToReach.get('1,2')).toBe(2);
            expect(pathfindingData.previousPosition.get('1,2')).toEqual(currentPos);
        });
    });
});
