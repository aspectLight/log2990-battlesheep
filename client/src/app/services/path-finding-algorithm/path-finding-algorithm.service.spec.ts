/* eslint-disable max-lines */
/* eslint-disable @typescript-eslint/no-explicit-any */

import { TestBed } from '@angular/core/testing';
import { GridCoordinate } from '@app/interfaces/core/coordinate.interface';
import { WorldObject } from '@app/interfaces/game/game-state.interface';
import { TerrainContext, TerrainTile } from '@app/interfaces/game/terrain.interface';
import { PathResult } from '@app/interfaces/movement/path.interface';
import {
    NeighborExplorationParams,
    PathReconstructionParams,
    PathSearchParams,
    PathfindingData,
    PositionValidationParams,
    QueueItem,
    ShortestPathParams,
} from '@app/interfaces/movement/pathfinding.interface';
import { SessionParticipant } from '@app/interfaces/player/player-state.interface';
import { PathAnalyzerService } from '@app/services/path-analyzer/path-analyzer.service';
import { PlayerInventoryService } from '@app/services/player-inventory/player-inventory.service';
import { Attribute } from '@common/enums/attribute.enum';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';
import { PathFindingAlgorithmService } from './path-finding-algorithm.service';

// Helper type for accessing private methods
type PrivatePathFindingAlgorithm = {
    [K in keyof PathFindingAlgorithmService]: PathFindingAlgorithmService[K];
} & {
    runDijkstra: (params: PathSearchParams) => boolean;
    reconstructPath: (params: PathReconstructionParams) => GridCoordinate[];
    calculatePathCost: (path: GridCoordinate[], terrain: TerrainTile[][]) => number;
    checkEarlyReturnConditions: (start: GridCoordinate, destination: GridCoordinate, otherPlayers?: SessionParticipant[]) => PathResult | null;
    initializeTerrainContext: (terrain: TerrainTile[][], objects: WorldObject[]) => TerrainContext;
    initializePathfindingData: (start: GridCoordinate) => PathfindingData;
    processPathfindingResults: (
        found: boolean,
        start: GridCoordinate,
        destination: GridCoordinate,
        pathfindingData: PathfindingData,
        terrain: TerrainTile[][],
    ) => PathResult;
    shouldSkipPosition: (position: GridCoordinate, start: GridCoordinate, visitedPositions: Set<string>) => boolean;
    markPositionAsVisited: (position: GridCoordinate, visitedPositions: Set<string>) => void;
    isDestinationReached: (currentPos: GridCoordinate, destination: GridCoordinate) => boolean;
    createNeighborParams: (
        current: QueueItem,
        directions: GridCoordinate[],
        terrainContext: TerrainContext,
        pathfindingData: PathfindingData,
        otherPlayers?: SessionParticipant[],
    ) => NeighborExplorationParams;
    processNeighbors: (params: NeighborExplorationParams) => void;
    addToQueue: (item: QueueItem, pathfindingData: PathfindingData) => void;
    getDirectionsForPathfinding: () => GridCoordinate[];
    sortQueueByLowestCost: (queue: QueueItem[]) => void;
    hasFlyingBootsItem: () => boolean;
    isValidNextPosition: (position: GridCoordinate, terrainContext: TerrainContext, otherPlayers?: SessionParticipant[]) => boolean;
    isWallTile: (position: GridCoordinate, terrain: TerrainTile[][]) => boolean;
};

// Constants for magic numbers
const MOCK_COST_1 = 1;
const MOCK_COST_2 = 2;
const MOCK_COST_3 = 3;
const MOCK_COST_5 = 5;
const MOCK_PATH_LENGTH_3 = 3;
const MOCK_PATH_LENGTH_4 = 4;
const MOCK_ROW_8 = 8;
const MOCK_ROW_9 = 9;
const MOCK_COL_8 = 8;
const MOCK_COL_9 = 9;
const NUM_CARDINAL_DIRECTIONS = 4;
const NUM_NEIGHBORS_3 = 3;
const NUM_NEIGHBORS_4 = 4;

describe('PathFindingAlgorithmService', () => {
    let service: PathFindingAlgorithmService;
    let privateService: PrivatePathFindingAlgorithm;
    let pathAnalyzerMock: jasmine.SpyObj<PathAnalyzerService>;
    let playerInventoryServiceMock: jasmine.SpyObj<PlayerInventoryService>;

    // Mock data
    const mockStart: GridCoordinate = { row: 0, col: 0 };
    const mockDestination: GridCoordinate = { row: 2, col: 2 };
    const mockTerrain: TerrainTile[][] = [
        [{ type: TileType.Grass }, { type: TileType.Grass }, { type: TileType.Grass }],
        [{ type: TileType.Grass }, { type: TileType.Wall }, { type: TileType.Grass }],
        [{ type: TileType.Grass }, { type: TileType.Grass }, { type: TileType.Grass }],
    ];
    const mockObjects: WorldObject[] = [{ id: '1', type: 'object1', position: { row: 1, col: 0 } }];
    const mockOtherPlayers: SessionParticipant[] = [
        {
            id: 'player1',
            name: 'Player 1',
            attributes: {
                [Attribute.Health]: 100,
                [Attribute.Speed]: 5,
                [Attribute.Attack]: 10,
                [Attribute.Defense]: 8,
            },
            position: { row: 0, col: 1 },
            hasAbandoned: false,
        },
    ];
    const mockObjectMap = new Map<string, WorldObject>([['1,0', { id: '1', type: 'object1', position: { row: 1, col: 0 } }]]);

    beforeEach(() => {
        pathAnalyzerMock = jasmine.createSpyObj('PathAnalyzerService', [
            'isSamePosition',
            'isPositionOccupiedByPlayer',
            'createObjectMap',
            'isValidPositionForPath',
            'getPositionKey',
            'getTileCost',
            'calculateMovementCost',
            'isOutOfBounds',
        ]);

        playerInventoryServiceMock = jasmine.createSpyObj('PlayerInventoryService', ['getInventoryItemTypes']);
        playerInventoryServiceMock.getInventoryItemTypes.and.returnValue([]);

        TestBed.configureTestingModule({
            providers: [
                PathFindingAlgorithmService,
                { provide: PathAnalyzerService, useValue: pathAnalyzerMock },
                { provide: PlayerInventoryService, useValue: playerInventoryServiceMock },
            ],
        });
        service = TestBed.inject(PathFindingAlgorithmService);
        privateService = service as unknown as PrivatePathFindingAlgorithm;
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('findShortestPath', () => {
        it('should return immediate result if start and destination are the same position', () => {
            // Arrange
            const params: ShortestPathParams = {
                terrain: mockTerrain,
                objects: mockObjects,
                start: mockStart,
                destination: mockStart,
                otherPlayers: mockOtherPlayers,
            };
            pathAnalyzerMock.isSamePosition.and.returnValue(true);

            // Act
            const result = service.findShortestPath(params);

            // Assert
            expect(result).toEqual({ path: [mockStart], cost: 0 });
            expect(pathAnalyzerMock.isSamePosition).toHaveBeenCalledWith(mockStart, mockStart);
        });

        it('should return empty path and infinite cost if destination is occupied by a player', () => {
            // Arrange
            const params: ShortestPathParams = {
                terrain: mockTerrain,
                objects: mockObjects,
                start: mockStart,
                destination: mockDestination,
                otherPlayers: mockOtherPlayers,
            };
            pathAnalyzerMock.isSamePosition.and.returnValue(false);
            pathAnalyzerMock.isPositionOccupiedByPlayer.and.returnValue(true);

            // Act
            const result = service.findShortestPath(params);

            // Assert
            expect(result).toEqual({ path: [], cost: Infinity });
            expect(pathAnalyzerMock.isPositionOccupiedByPlayer).toHaveBeenCalledWith(mockDestination, mockOtherPlayers);
        });

        it('should find a valid path when one exists', () => {
            // Arrange
            const params: ShortestPathParams = {
                terrain: mockTerrain,
                objects: mockObjects,
                start: mockStart,
                destination: mockDestination,
                otherPlayers: [],
            };

            pathAnalyzerMock.isSamePosition.and.callFake((a, b) => a.row === b.row && a.col === b.col);
            pathAnalyzerMock.isPositionOccupiedByPlayer.and.returnValue(false);
            pathAnalyzerMock.createObjectMap.and.returnValue(mockObjectMap);
            pathAnalyzerMock.getPositionKey.and.callFake((pos) => `${pos.row},${pos.col}`);
            pathAnalyzerMock.calculateMovementCost.and.returnValue(MOCK_COST_1);

            const expectedPath = [
                { row: 0, col: 0 },
                { row: 0, col: 1 },
                { row: 0, col: 2 },
                { row: 1, col: 2 },
                { row: 2, col: 2 },
            ];
            const expectedPathCost = 4;

            spyOn(privateService, 'runDijkstra').and.returnValue(true);
            spyOn(privateService, 'reconstructPath').and.returnValue(expectedPath);
            spyOn(privateService, 'calculatePathCost').and.returnValue(expectedPathCost);
            spyOn(privateService, 'initializeTerrainContext').and.callThrough();
            spyOn(privateService, 'initializePathfindingData').and.callThrough();
            spyOn(privateService, 'processPathfindingResults').and.callThrough();

            pathAnalyzerMock.createObjectMap.and.returnValue(mockObjectMap);

            // Act
            const result = service.findShortestPath(params);

            // Assert
            expect(result).toEqual({ path: expectedPath, cost: expectedPathCost });
            expect(pathAnalyzerMock.isPositionOccupiedByPlayer).toHaveBeenCalledWith(mockDestination, []);
            expect(privateService.initializeTerrainContext).toHaveBeenCalledWith(mockTerrain, mockObjects);
            expect(privateService.initializePathfindingData).toHaveBeenCalledWith(mockStart);
            expect(privateService.runDijkstra).toHaveBeenCalled();
            expect(privateService.processPathfindingResults).toHaveBeenCalled();
            expect(privateService.reconstructPath).toHaveBeenCalled();
            expect(privateService.calculatePathCost).toHaveBeenCalledWith(expectedPath, mockTerrain);
        });

        it('should return empty path when no path is found', () => {
            // Arrange
            const params: ShortestPathParams = {
                terrain: mockTerrain,
                objects: mockObjects,
                start: mockStart,
                destination: mockDestination,
                otherPlayers: [],
            };

            pathAnalyzerMock.isSamePosition.and.returnValue(false);
            pathAnalyzerMock.isPositionOccupiedByPlayer.and.returnValue(false);
            pathAnalyzerMock.createObjectMap.and.returnValue(mockObjectMap);
            pathAnalyzerMock.getPositionKey.and.callFake((pos) => `${pos.row},${pos.col}`);

            spyOn(privateService, 'runDijkstra').and.returnValue(false);
            spyOn(privateService, 'processPathfindingResults').and.callThrough();

            // Act
            const result = service.findShortestPath(params);

            // Assert
            expect(result).toEqual({ path: [], cost: Infinity });
            expect(privateService.runDijkstra).toHaveBeenCalled();
            expect(privateService.processPathfindingResults).toHaveBeenCalled();
        });
    });

    describe('private methods', () => {
        describe('checkEarlyReturnConditions', () => {
            it('should return path with start position and zero cost if start and destination are the same', () => {
                // Arrange
                pathAnalyzerMock.isSamePosition.and.returnValue(true);

                // Act
                const result = privateService.checkEarlyReturnConditions(mockStart, mockStart, []);

                // Assert
                expect(result).toEqual({ path: [mockStart], cost: 0 });
            });

            it('should return empty path and infinite cost if destination is occupied by a player', () => {
                // Arrange
                pathAnalyzerMock.isSamePosition.and.returnValue(false);
                pathAnalyzerMock.isPositionOccupiedByPlayer.and.returnValue(true);

                // Act
                const result = privateService.checkEarlyReturnConditions(mockStart, mockDestination, mockOtherPlayers);

                // Assert
                expect(result).toEqual({ path: [], cost: Infinity });
            });

            it('should return null if no early return conditions are met', () => {
                // Arrange
                pathAnalyzerMock.isSamePosition.and.returnValue(false);
                pathAnalyzerMock.isPositionOccupiedByPlayer.and.returnValue(false);

                // Act
                const result = privateService.checkEarlyReturnConditions(mockStart, mockDestination, mockOtherPlayers);

                // Assert
                expect(result).toBeNull();
            });
        });

        describe('initializeTerrainContext', () => {
            it('should initialize terrain context with terrain, objects, and object map', () => {
                // Arrange
                pathAnalyzerMock.createObjectMap.and.returnValue(mockObjectMap);

                // Act
                const result = privateService.initializeTerrainContext(mockTerrain, mockObjects);

                // Assert
                expect(result).toEqual({
                    terrain: mockTerrain,
                    objects: mockObjects,
                    objectMap: mockObjectMap,
                });
                expect(pathAnalyzerMock.createObjectMap).toHaveBeenCalledWith(mockObjects);
            });
        });

        describe('initializePathfindingData', () => {
            it('should initialize pathfinding data with start position', () => {
                // Arrange
                pathAnalyzerMock.getPositionKey.and.returnValue('0,0');

                // Act
                const result = privateService.initializePathfindingData(mockStart);

                // Assert
                expect(result.visitedPositions).toEqual(new Set<string>());
                expect(result.costToReach.get('0,0')).toBe(0);
                expect(result.previousPosition.size).toBe(0);
                expect(result.queue).toEqual([{ pos: mockStart, cost: 0 }]);
                expect(pathAnalyzerMock.getPositionKey).toHaveBeenCalledWith(mockStart);
            });
        });

        describe('processPathfindingResults', () => {
            it('should return empty path and infinite cost when path is not found', () => {
                // Arrange
                const pathfindingData: PathfindingData = {
                    visitedPositions: new Set<string>(),
                    costToReach: new Map<string, number>(),
                    previousPosition: new Map<string, GridCoordinate>(),
                    queue: [],
                };

                // Act
                const result = privateService.processPathfindingResults(false, mockStart, mockDestination, pathfindingData, mockTerrain);

                // Assert
                expect(result).toEqual({ path: [], cost: Infinity });
            });

            it('should return reconstructed path and calculated cost when path is found', () => {
                // Arrange
                const pathfindingData: PathfindingData = {
                    visitedPositions: new Set<string>(),
                    costToReach: new Map<string, number>(),
                    previousPosition: new Map<string, GridCoordinate>(),
                    queue: [],
                };

                const expectedPath = [mockStart, mockDestination];
                const expectedCost = MOCK_COST_2;

                spyOn(privateService, 'reconstructPath').and.returnValue(expectedPath);
                spyOn(privateService, 'calculatePathCost').and.returnValue(expectedCost);

                // Act
                const result = privateService.processPathfindingResults(true, mockStart, mockDestination, pathfindingData, mockTerrain);

                // Assert
                expect(result).toEqual({ path: expectedPath, cost: expectedCost });
                expect(privateService.reconstructPath).toHaveBeenCalledWith({
                    start: mockStart,
                    destination: mockDestination,
                    previousPosition: pathfindingData.previousPosition,
                });
                expect(privateService.calculatePathCost).toHaveBeenCalledWith(expectedPath, mockTerrain);
            });
        });

        describe('calculatePathCost', () => {
            it('should sum up the movement costs for all steps in the path', () => {
                // Arrange
                const path = [
                    { row: 0, col: 0 },
                    { row: 0, col: 1 },
                    { row: 0, col: 2 },
                ];
                const terrain: TerrainTile[][] = [[{ type: TileType.Grass }, { type: TileType.Grass }, { type: TileType.Grass }]];
                const steps = path.length - 1;
                const expectedCost = steps * MOCK_COST_1;

                pathAnalyzerMock.calculateMovementCost.and.returnValue(MOCK_COST_1);

                // Act
                const result = privateService.calculatePathCost(path, terrain);

                // Assert
                expect(result).toBe(expectedCost);
                expect(pathAnalyzerMock.calculateMovementCost).toHaveBeenCalledTimes(steps);
                expect(pathAnalyzerMock.calculateMovementCost).toHaveBeenCalledWith(path[1], terrain);
                expect(pathAnalyzerMock.calculateMovementCost).toHaveBeenCalledWith(path[2], terrain);
            });

            it('should return 0 for a path with only one position', () => {
                // Arrange
                const path = [{ row: 0, col: 0 }];
                const terrain: TerrainTile[][] = [[{ type: TileType.Grass }]];

                // Act
                const result = privateService.calculatePathCost(path, terrain);

                // Assert
                expect(result).toBe(0);
                expect(pathAnalyzerMock.calculateMovementCost).not.toHaveBeenCalled();
            });
        });

        describe('runDijkstra', () => {
            it('should return true when a path exists and destination is reached', () => {
                // Arrange
                const simpleTerrain: TerrainTile[][] = [
                    [{ type: TileType.Grass }, { type: TileType.Grass }],
                    [{ type: TileType.Grass }, { type: TileType.Grass }],
                ];
                const terrainContext: TerrainContext = {
                    terrain: simpleTerrain,
                    objects: [],
                    objectMap: new Map(),
                };
                const startPos: GridCoordinate = { row: 0, col: 0 };
                const destPos: GridCoordinate = { row: 1, col: 1 };
                const rows = simpleTerrain.length;
                const cols = simpleTerrain[0].length;

                const pathfindingData: PathfindingData = privateService.initializePathfindingData(startPos);

                const pathParams: PathSearchParams = {
                    start: startPos,
                    destination: destPos,
                    terrainContext,
                    pathfindingData,
                    otherPlayers: [],
                };

                // Mock dependencies
                pathAnalyzerMock.isSamePosition.and.callFake((a, b) => a.row === b.row && a.col === b.col);
                pathAnalyzerMock.getPositionKey.and.callFake((pos) => `${pos.row},${pos.col}`);
                pathAnalyzerMock.isValidPositionForPath.and.callFake((params: PositionValidationParams) => {
                    const { position } = params;
                    return position.row >= 0 && position.row < rows && position.col >= 0 && position.col < cols;
                });
                pathAnalyzerMock.isOutOfBounds.and.callFake((pos, terrain) => {
                    return pos.row < 0 || pos.row >= terrain.length || pos.col < 0 || pos.col >= terrain[0].length;
                });
                pathAnalyzerMock.getTileCost.and.returnValue(MOCK_COST_1);
                playerInventoryServiceMock.getInventoryItemTypes.and.returnValue([]);

                // Spy on internal methods
                spyOn<any>(privateService, 'sortQueueByLowestCost').and.callThrough();
                spyOn<any>(privateService, 'shouldSkipPosition').and.callThrough();
                spyOn<any>(privateService, 'markPositionAsVisited').and.callThrough();
                spyOn<any>(privateService, 'isDestinationReached').and.callThrough();
                spyOn<any>(privateService, 'createNeighborParams').and.callThrough();
                spyOn<any>(privateService, 'processNeighbors').and.callThrough();
                spyOn<any>(privateService, 'addToQueue').and.callThrough();
                spyOn<any>(privateService, 'getDirectionsForPathfinding').and.callThrough();
                spyOn<any>(privateService, 'hasFlyingBootsItem').and.callThrough();
                spyOn<any>(privateService, 'isValidNextPosition').and.callThrough();

                // Act
                const result = privateService.runDijkstra(pathParams);

                // Assert
                expect(result).toBe(true);
                expect(privateService.sortQueueByLowestCost).toHaveBeenCalled();
                expect(privateService.processNeighbors).toHaveBeenCalled();
                expect(privateService.isDestinationReached).toHaveBeenCalledWith(destPos, destPos);
                const destKey = pathAnalyzerMock.getPositionKey(destPos);
                expect(pathfindingData.costToReach.has(destKey)).toBe(true);
                expect(pathfindingData.previousPosition.has(destKey)).toBe(true);
            });

            it('should return false when no path exists due to obstacles', () => {
                // Arrange
                const blockedTerrain: TerrainTile[][] = [
                    [{ type: TileType.Grass }, { type: TileType.Wall }, { type: TileType.Grass }],
                    [{ type: TileType.Grass }, { type: TileType.Wall }, { type: TileType.Grass }],
                    [{ type: TileType.Grass }, { type: TileType.Wall }, { type: TileType.Grass }],
                ];
                const terrainContext: TerrainContext = {
                    terrain: blockedTerrain,
                    objects: [],
                    objectMap: new Map(),
                };
                const startPos: GridCoordinate = { row: 1, col: 0 };
                const destPos: GridCoordinate = { row: 1, col: 2 };
                const rows = blockedTerrain.length;
                const cols = blockedTerrain[0].length;

                const pathfindingData: PathfindingData = privateService.initializePathfindingData(startPos);

                const pathParams: PathSearchParams = {
                    start: startPos,
                    destination: destPos,
                    terrainContext,
                    pathfindingData,
                    otherPlayers: [],
                };

                // Mock dependencies
                pathAnalyzerMock.isSamePosition.and.callFake((a, b) => a.row === b.row && a.col === b.col);
                pathAnalyzerMock.getPositionKey.and.callFake((pos) => `${pos.row},${pos.col}`);
                pathAnalyzerMock.isValidPositionForPath.and.callFake((params: PositionValidationParams) => {
                    const { position, terrainContext: context } = params;
                    const isValid =
                        position.row >= 0 &&
                        position.row < rows &&
                        position.col >= 0 &&
                        position.col < cols &&
                        context.terrain[position.row][position.col].type !== TileType.Wall;
                    return isValid;
                });
                pathAnalyzerMock.isOutOfBounds.and.callFake((pos, terrain) => {
                    return pos.row < 0 || pos.row >= terrain.length || pos.col < 0 || pos.col >= terrain[0].length;
                });
                pathAnalyzerMock.getTileCost.and.returnValue(MOCK_COST_1);
                playerInventoryServiceMock.getInventoryItemTypes.and.returnValue([]);

                // Spy on internal methods
                spyOn<any>(privateService, 'processNeighbors').and.callThrough();
                spyOn<any>(privateService, 'isDestinationReached').and.callThrough();
                spyOn<any>(privateService, 'hasFlyingBootsItem').and.callThrough();
                spyOn<any>(privateService, 'isValidNextPosition').and.callThrough();

                // Act
                const result = privateService.runDijkstra(pathParams);

                // Assert
                expect(result).toBe(false);
                expect(privateService.processNeighbors).toHaveBeenCalled();
                const destKey = pathAnalyzerMock.getPositionKey(destPos);
                expect(pathfindingData.costToReach.has(destKey)).toBe(false);
                expect(privateService.isDestinationReached).not.toHaveBeenCalledWith(destPos, destPos);
            });

            it('should return false when the queue becomes empty before reaching the destination', () => {
                // Arrange - Use the same blocked scenario as above
                const blockedTerrain: TerrainTile[][] = [
                    [{ type: TileType.Grass }, { type: TileType.Wall }, { type: TileType.Grass }],
                    [{ type: TileType.Grass }, { type: TileType.Wall }, { type: TileType.Grass }],
                    [{ type: TileType.Grass }, { type: TileType.Wall }, { type: TileType.Grass }],
                ];
                const terrainContext: TerrainContext = {
                    terrain: blockedTerrain,
                    objects: [],
                    objectMap: new Map(),
                };
                const startPos: GridCoordinate = { row: 1, col: 0 };
                const destPos: GridCoordinate = { row: 1, col: 2 };
                const rows = blockedTerrain.length;
                const cols = blockedTerrain[0].length;

                const pathfindingData: PathfindingData = privateService.initializePathfindingData(startPos);
                const pathParams: PathSearchParams = {
                    start: startPos,
                    destination: destPos,
                    terrainContext,
                    pathfindingData,
                    otherPlayers: [],
                };

                // Mocks setup
                pathAnalyzerMock.isSamePosition.and.callFake((a, b) => a.row === b.row && a.col === b.col);
                pathAnalyzerMock.getPositionKey.and.callFake((pos) => `${pos.row},${pos.col}`);
                pathAnalyzerMock.isValidPositionForPath.and.callFake((params: PositionValidationParams) => {
                    const { position, terrainContext: context } = params;
                    return (
                        position.row >= 0 &&
                        position.row < rows &&
                        position.col >= 0 &&
                        position.col < cols &&
                        context.terrain[position.row][position.col].type !== TileType.Wall
                    );
                });
                pathAnalyzerMock.isOutOfBounds.and.callFake((pos, terrain) => {
                    return pos.row < 0 || pos.row >= terrain.length || pos.col < 0 || pos.col >= terrain[0].length;
                });
                pathAnalyzerMock.getTileCost.and.returnValue(MOCK_COST_1);
                playerInventoryServiceMock.getInventoryItemTypes.and.returnValue([]);

                spyOn<any>(privateService, 'hasFlyingBootsItem').and.callThrough();
                spyOn<any>(privateService, 'isValidNextPosition').and.callThrough();

                // Act
                const result = privateService.runDijkstra(pathParams);

                // Assert
                expect(result).toBe(false);
                expect(pathfindingData.queue.length).toBe(0);
            });
        });

        describe('createNeighborParams', () => {
            it('should create params object with current position and cost', () => {
                // Arrange
                const currentCost = MOCK_COST_5;
                const current: QueueItem = { pos: mockStart, cost: currentCost };
                const directions: GridCoordinate[] = [{ row: 0, col: 1 }];
                const terrainContext: TerrainContext = {
                    terrain: mockTerrain,
                    objects: mockObjects,
                    objectMap: mockObjectMap,
                };
                const pathfindingData: PathfindingData = {
                    visitedPositions: new Set<string>(),
                    costToReach: new Map<string, number>([['0,0', currentCost]]),
                    previousPosition: new Map<string, GridCoordinate>(),
                    queue: [],
                };

                pathAnalyzerMock.getPositionKey.and.returnValue('0,0');

                // Act
                const result = privateService.createNeighborParams(current, directions, terrainContext, pathfindingData, mockOtherPlayers);

                // Assert
                expect(result).toEqual({
                    currentPos: mockStart,
                    currentCost,
                    directions,
                    terrainContext,
                    pathfindingData,
                    otherPlayers: mockOtherPlayers,
                });
                expect(pathAnalyzerMock.getPositionKey).toHaveBeenCalledWith(mockStart);
                expect(pathfindingData.costToReach.get('0,0')).toBe(currentCost);
            });

            it('should use cost 0 if current position not found in costToReach (should not happen in valid flow)', () => {
                // Arrange
                const current: QueueItem = { pos: mockStart, cost: 0 };
                const directions: GridCoordinate[] = [{ row: 0, col: 1 }];
                const terrainContext: TerrainContext = { terrain: mockTerrain, objects: [], objectMap: new Map() };
                const pathfindingData: PathfindingData = {
                    visitedPositions: new Set<string>(),
                    costToReach: new Map<string, number>(),
                    previousPosition: new Map<string, GridCoordinate>(),
                    queue: [],
                };

                pathAnalyzerMock.getPositionKey.and.returnValue('0,0');

                // Act
                const result = privateService.createNeighborParams(current, directions, terrainContext, pathfindingData);

                // Assert
                expect(result.currentCost).toBe(0);
            });
        });

        describe('getDirectionsForPathfinding', () => {
            it('should return the four cardinal directions', () => {
                // Act
                const result = privateService.getDirectionsForPathfinding();

                // Assert
                expect(result.length).toBe(NUM_CARDINAL_DIRECTIONS);
                expect(result).toEqual([
                    { row: -1, col: 0 },
                    { row: 0, col: 1 },
                    { row: 1, col: 0 },
                    { row: 0, col: -1 },
                ]);
            });
        });

        describe('sortQueueByLowestCost', () => {
            it('should sort the queue by cost in ascending order', () => {
                // Arrange
                const queue: QueueItem[] = [
                    { pos: { row: 0, col: 0 }, cost: MOCK_COST_3 },
                    { pos: { row: 0, col: 1 }, cost: MOCK_COST_1 },
                    { pos: { row: 1, col: 0 }, cost: MOCK_COST_2 },
                ];

                // Act
                privateService.sortQueueByLowestCost(queue);

                // Assert
                expect(queue[0]).toEqual(jasmine.objectContaining({ cost: MOCK_COST_1 }));
                expect(queue[1]).toEqual(jasmine.objectContaining({ cost: MOCK_COST_2 }));
                expect(queue[2]).toEqual(jasmine.objectContaining({ cost: MOCK_COST_3 }));
            });

            it('should handle an empty queue', () => {
                // Arrange
                const queue: QueueItem[] = [];

                // Act & Assert
                expect(() => privateService.sortQueueByLowestCost(queue)).not.toThrow();
                expect(queue).toEqual([]);
            });

            it('should handle a queue with one item', () => {
                // Arrange
                const itemCost = MOCK_COST_5;
                const queue: QueueItem[] = [{ pos: { row: 0, col: 0 }, cost: itemCost }];

                // Act
                privateService.sortQueueByLowestCost(queue);

                // Assert
                expect(queue).toEqual([{ pos: { row: 0, col: 0 }, cost: itemCost }]);
            });
        });

        describe('shouldSkipPosition', () => {
            it('should return true if position is visited and not the start position', () => {
                // Arrange
                const position = { row: 1, col: 1 };
                const start = { row: 0, col: 0 };
                const visitedPositions = new Set<string>(['1,1']);

                pathAnalyzerMock.getPositionKey.and.callFake((pos) => `${pos.row},${pos.col}`);

                // Act
                const result = privateService.shouldSkipPosition(position, start, visitedPositions);

                // Assert
                expect(result).toBe(true);
                expect(pathAnalyzerMock.getPositionKey).toHaveBeenCalledWith(position);
                expect(pathAnalyzerMock.getPositionKey).toHaveBeenCalledWith(start);
            });

            it('should return false if position is not visited', () => {
                // Arrange
                const position = { row: 1, col: 1 };
                const start = { row: 0, col: 0 };
                const visitedPositions = new Set<string>();

                pathAnalyzerMock.getPositionKey.and.callFake((pos) => `${pos.row},${pos.col}`);

                // Act
                const result = privateService.shouldSkipPosition(position, start, visitedPositions);

                // Assert
                expect(result).toBe(false);
            });

            it('should return false if position is the start position (even if visited)', () => {
                // Arrange
                const position = { row: 0, col: 0 };
                const start = { row: 0, col: 0 };
                const visitedPositions = new Set<string>(['0,0']);

                pathAnalyzerMock.getPositionKey.and.callFake((pos) => `${pos.row},${pos.col}`);

                // Act
                const result = privateService.shouldSkipPosition(position, start, visitedPositions);

                // Assert
                expect(result).toBe(false);
            });
        });

        describe('markPositionAsVisited', () => {
            it('should add position key to visited positions set', () => {
                // Arrange
                const position = { row: 1, col: 1 };
                const visitedPositions = new Set<string>();
                const positionKey = '1,1';

                pathAnalyzerMock.getPositionKey.and.returnValue(positionKey);

                // Act
                privateService.markPositionAsVisited(position, visitedPositions);

                // Assert
                expect(visitedPositions.has(positionKey)).toBe(true);
                expect(pathAnalyzerMock.getPositionKey).toHaveBeenCalledWith(position);
            });
        });

        describe('isDestinationReached', () => {
            it('should return true if current position is the destination', () => {
                // Arrange
                const currentPos = { row: 2, col: 2 };
                const destination = { row: 2, col: 2 };

                pathAnalyzerMock.isSamePosition.and.returnValue(true);

                // Act
                const result = privateService.isDestinationReached(currentPos, destination);

                // Assert
                expect(result).toBe(true);
                expect(pathAnalyzerMock.isSamePosition).toHaveBeenCalledWith(currentPos, destination);
            });

            it('should return false if current position is not the destination', () => {
                // Arrange
                const currentPos = { row: 1, col: 1 };
                const destination = { row: 2, col: 2 };

                pathAnalyzerMock.isSamePosition.and.returnValue(false);

                // Act
                const result = privateService.isDestinationReached(currentPos, destination);

                // Assert
                expect(result).toBe(false);
                expect(pathAnalyzerMock.isSamePosition).toHaveBeenCalledWith(currentPos, destination);
            });
        });

        describe('processNeighbors', () => {
            let currentPos: GridCoordinate;
            let directions: GridCoordinate[];
            let terrainContext: TerrainContext;
            let pathfindingData: PathfindingData;
            let baseParams: Omit<NeighborExplorationParams, 'currentCost'>;
            const initialCurrentCost = MOCK_COST_2;
            const tileCost = MOCK_COST_1;
            const expectedNeighborCost = initialCurrentCost + tileCost;

            beforeEach(() => {
                currentPos = { row: 1, col: 1 };
                directions = privateService.getDirectionsForPathfinding();
                const processTerrain: TerrainTile[][] = [
                    [{ type: TileType.Grass }, { type: TileType.Grass }, { type: TileType.Grass }],
                    [{ type: TileType.Grass }, { type: TileType.Grass }, { type: TileType.Grass }],
                    [{ type: TileType.Grass }, { type: TileType.Grass }, { type: TileType.Grass }],
                ];
                terrainContext = {
                    terrain: processTerrain,
                    objects: [],
                    objectMap: new Map(),
                };
                pathfindingData = {
                    visitedPositions: new Set<string>(),
                    costToReach: new Map<string, number>([['1,1', initialCurrentCost]]),
                    previousPosition: new Map<string, GridCoordinate>(),
                    queue: [],
                };

                baseParams = {
                    currentPos,
                    directions,
                    terrainContext,
                    pathfindingData,
                    otherPlayers: [],
                };

                pathAnalyzerMock.getPositionKey.and.callFake((pos) => `${pos.row},${pos.col}`);
                pathAnalyzerMock.isValidPositionForPath.and.returnValue(true);
                pathAnalyzerMock.getTileCost.and.returnValue(tileCost);

                spyOn(privateService, 'addToQueue');
            });

            it('should process all valid neighbors and update pathfinding data correctly', () => {
                // Arrange
                const params: NeighborExplorationParams = { ...baseParams, currentCost: initialCurrentCost };

                // Act
                privateService.processNeighbors(params);

                // Assert
                expect(pathfindingData.costToReach.get('0,1')).toBe(expectedNeighborCost);
                expect(pathfindingData.previousPosition.get('0,1')).toEqual(currentPos);
                expect(pathfindingData.costToReach.get('1,2')).toBe(expectedNeighborCost);
                expect(pathfindingData.previousPosition.get('1,2')).toEqual(currentPos);
                expect(pathfindingData.costToReach.get('2,1')).toBe(expectedNeighborCost);
                expect(pathfindingData.previousPosition.get('2,1')).toEqual(currentPos);
                expect(pathfindingData.costToReach.get('1,0')).toBe(expectedNeighborCost);
                expect(pathfindingData.previousPosition.get('1,0')).toEqual(currentPos);

                expect(privateService.addToQueue).toHaveBeenCalledTimes(NUM_NEIGHBORS_4);
                expect(privateService.addToQueue).toHaveBeenCalledWith(
                    jasmine.objectContaining({ pos: { row: 0, col: 1 }, cost: expectedNeighborCost }),
                    pathfindingData,
                );
                expect(privateService.addToQueue).toHaveBeenCalledWith(
                    jasmine.objectContaining({ pos: { row: 1, col: 2 }, cost: expectedNeighborCost }),
                    pathfindingData,
                );
                expect(privateService.addToQueue).toHaveBeenCalledWith(
                    jasmine.objectContaining({ pos: { row: 2, col: 1 }, cost: expectedNeighborCost }),
                    pathfindingData,
                );
                expect(privateService.addToQueue).toHaveBeenCalledWith(
                    jasmine.objectContaining({ pos: { row: 1, col: 0 }, cost: expectedNeighborCost }),
                    pathfindingData,
                );
            });

            it('should skip already visited neighbors', () => {
                // Arrange
                pathfindingData.visitedPositions.add('0,1');
                const params: NeighborExplorationParams = { ...baseParams, currentCost: initialCurrentCost };

                // Act
                privateService.processNeighbors(params);

                // Assert
                expect(pathfindingData.costToReach.has('0,1')).toBe(false);
                expect(pathfindingData.previousPosition.has('0,1')).toBe(false);
                expect(privateService.addToQueue).toHaveBeenCalledTimes(NUM_NEIGHBORS_3);
                expect(privateService.addToQueue).not.toHaveBeenCalledWith(jasmine.objectContaining({ pos: { row: 0, col: 1 } }), pathfindingData);
            });

            it('should skip invalid neighbors (e.g., walls, occupied)', () => {
                // Arrange
                pathAnalyzerMock.isValidPositionForPath.and.callFake((validationParams: PositionValidationParams) => {
                    return !(validationParams.position.row === 1 && validationParams.position.col === 2);
                });
                const params: NeighborExplorationParams = { ...baseParams, currentCost: initialCurrentCost };

                // Act
                privateService.processNeighbors(params);

                // Assert
                expect(pathfindingData.costToReach.has('1,2')).toBe(false);
                expect(pathfindingData.previousPosition.has('1,2')).toBe(false);
                expect(privateService.addToQueue).toHaveBeenCalledTimes(NUM_NEIGHBORS_3);
                expect(privateService.addToQueue).not.toHaveBeenCalledWith(jasmine.objectContaining({ pos: { row: 1, col: 2 } }), pathfindingData);
                expect(pathAnalyzerMock.isValidPositionForPath).toHaveBeenCalledTimes(NUM_NEIGHBORS_4);
            });

            it('should update cost and previous position if a lower cost path to a neighbor is found', () => {
                // Arrange
                const higherExistingCost = MOCK_COST_5;
                pathfindingData.costToReach.set('2,1', higherExistingCost);
                pathfindingData.previousPosition.set('2,1', { row: MOCK_ROW_9, col: MOCK_COL_9 });

                const params: NeighborExplorationParams = { ...baseParams, currentCost: initialCurrentCost };

                // Act
                privateService.processNeighbors(params);

                // Assert
                expect(pathfindingData.costToReach.get('2,1')).toBe(expectedNeighborCost); // Updated from 5 to 3
                expect(pathfindingData.previousPosition.get('2,1')).toEqual(currentPos);
                expect(privateService.addToQueue).toHaveBeenCalledTimes(NUM_NEIGHBORS_4);
                expect(privateService.addToQueue).toHaveBeenCalledWith(
                    jasmine.objectContaining({ pos: { row: 2, col: 1 }, cost: expectedNeighborCost }),
                    pathfindingData,
                );
            });

            it('should not update cost if a higher or equal cost path to a neighbor is found', () => {
                // Arrange
                const lowerExistingCost = MOCK_COST_1;
                pathfindingData.costToReach.set('1,0', lowerExistingCost);
                const originalPrev = { row: MOCK_ROW_8, col: MOCK_COL_8 };
                pathfindingData.previousPosition.set('1,0', originalPrev);

                const params: NeighborExplorationParams = { ...baseParams, currentCost: initialCurrentCost };

                // Act
                privateService.processNeighbors(params);

                // Assert
                expect(pathfindingData.costToReach.get('1,0')).toBe(lowerExistingCost);
                expect(pathfindingData.previousPosition.get('1,0')).toEqual(originalPrev);
                expect(privateService.addToQueue).toHaveBeenCalledTimes(NUM_NEIGHBORS_3);
                expect(privateService.addToQueue).not.toHaveBeenCalledWith(jasmine.objectContaining({ pos: { row: 1, col: 0 } }), pathfindingData);
            });
        });

        describe('addToQueue', () => {
            it('should add the item to the pathfinding data queue', () => {
                // Arrange
                const item: QueueItem = { pos: { row: 0, col: 1 }, cost: MOCK_COST_1 };
                const pathfindingData: PathfindingData = {
                    visitedPositions: new Set<string>(),
                    costToReach: new Map<string, number>(),
                    previousPosition: new Map<string, GridCoordinate>(),
                    queue: [{ pos: { row: 0, col: 0 }, cost: 0 }],
                };
                const initialQueueLength = pathfindingData.queue.length;

                // Act
                privateService.addToQueue(item, pathfindingData);

                // Assert
                expect(pathfindingData.queue.length).toBe(initialQueueLength + 1);
                expect(pathfindingData.queue).toContain(item);
                expect(pathfindingData.queue[1]).toBe(item);
            });
        });

        describe('reconstructPath', () => {
            it('should reconstruct the path correctly from destination back to start', () => {
                // Arrange
                const start = { row: 0, col: 0 };
                const mid1 = { row: 0, col: 1 };
                const mid2 = { row: 1, col: 1 };
                const destination = { row: 1, col: 2 };

                const previousPosition = new Map<string, GridCoordinate>([
                    ['0,1', start],
                    ['1,1', mid1],
                    ['1,2', mid2],
                ]);

                const params: PathReconstructionParams = {
                    start,
                    destination,
                    previousPosition,
                };

                pathAnalyzerMock.isSamePosition.and.callFake((a, b) => a.row === b.row && a.col === b.col);
                pathAnalyzerMock.getPositionKey.and.callFake((pos) => `${pos.row},${pos.col}`);

                // Act
                const result = privateService.reconstructPath(params);

                // Assert
                expect(result).toEqual([start, mid1, mid2, destination]);
                expect(pathAnalyzerMock.isSamePosition).toHaveBeenCalledTimes(MOCK_PATH_LENGTH_4);
                expect(pathAnalyzerMock.getPositionKey).toHaveBeenCalledTimes(MOCK_PATH_LENGTH_3);
            });

            it('should return only the destination if it cannot be traced back to the start', () => {
                // Arrange
                const start = { row: 0, col: 0 };
                const destination = { row: 0, col: 2 };

                const previousPosition = new Map<string, GridCoordinate>([['0,1', start]]);

                const params: PathReconstructionParams = {
                    start,
                    destination,
                    previousPosition,
                };

                pathAnalyzerMock.isSamePosition.and.returnValue(false);
                pathAnalyzerMock.getPositionKey.and.returnValue('0,2');

                // Act
                const result = privateService.reconstructPath(params);

                // Assert
                expect(result).toEqual([destination]);
                expect(pathAnalyzerMock.isSamePosition).toHaveBeenCalledWith(destination, start);
                expect(pathAnalyzerMock.getPositionKey).toHaveBeenCalledWith(destination);
            });

            it('should return just the start position if start and destination are the same', () => {
                // Arrange
                const start = { row: 0, col: 0 };
                const destination = { row: 0, col: 0 };
                const previousPosition = new Map<string, GridCoordinate>();
                const params: PathReconstructionParams = { start, destination, previousPosition };

                pathAnalyzerMock.isSamePosition.and.returnValue(true);

                // Act
                const result = privateService.reconstructPath(params);

                // Assert
                expect(result).toEqual([start]);
                expect(pathAnalyzerMock.isSamePosition).toHaveBeenCalledWith(destination, start);
                expect(pathAnalyzerMock.getPositionKey).not.toHaveBeenCalled();
            });
        });

        describe('hasFlyingBootsItem', () => {
            it('should return true when inventory contains flying boots', () => {
                // Arrange
                playerInventoryServiceMock.getInventoryItemTypes.and.returnValue([ItemType.Potion, ItemType.FlyingBoots]);

                // Act
                const result = (privateService as any).hasFlyingBootsItem();

                // Assert
                expect(result).toBe(true);
                expect(playerInventoryServiceMock.getInventoryItemTypes).toHaveBeenCalled();
            });

            it('should return false when inventory does not contain flying boots', () => {
                // Arrange
                playerInventoryServiceMock.getInventoryItemTypes.and.returnValue([ItemType.Potion]);

                // Act
                const result = (privateService as any).hasFlyingBootsItem();

                // Assert
                expect(result).toBe(false);
                expect(playerInventoryServiceMock.getInventoryItemTypes).toHaveBeenCalled();
            });
        });

        describe('isValidNextPosition', () => {
            const terrain: TerrainTile[][] = [
                [{ type: TileType.Grass }, { type: TileType.Grass }],
                [{ type: TileType.Wall }, { type: TileType.Grass }],
            ];
            const terrainContext: TerrainContext = {
                terrain,
                objects: [],
                objectMap: new Map(),
            };

            it('should call isValidPositionForPath when position is not a wall', () => {
                // Arrange
                const normalPosition: GridCoordinate = { row: 0, col: 0 };
                pathAnalyzerMock.isValidPositionForPath.and.returnValue(true);
                spyOn<any>(privateService, 'isWallTile').and.returnValue(false);

                // Act
                const result = (privateService as any).isValidNextPosition(normalPosition, terrainContext);

                // Assert
                expect(result).toBe(true);
                expect(pathAnalyzerMock.isValidPositionForPath).toHaveBeenCalled();
                expect((privateService as any).isWallTile).toHaveBeenCalledWith(normalPosition, terrain);
            });

            it('should allow movement through walls when player has flying boots', () => {
                // Arrange
                const wallPosition: GridCoordinate = { row: 1, col: 1 };
                spyOn<any>(privateService, 'isWallTile').and.returnValue(true);
                spyOn<any>(privateService, 'hasFlyingBootsItem').and.returnValue(true);
                pathAnalyzerMock.isOutOfBounds.and.returnValue(false);
                pathAnalyzerMock.isPositionOccupiedByPlayer.and.returnValue(false);

                // Act
                const result = (privateService as any).isValidNextPosition(wallPosition, terrainContext);

                // Assert
                expect(result).toBe(true);
                expect((privateService as any).isWallTile).toHaveBeenCalledWith(wallPosition, terrain);
                expect((privateService as any).hasFlyingBootsItem).toHaveBeenCalled();
                expect(pathAnalyzerMock.isOutOfBounds).toHaveBeenCalled();
            });

            it('should not allow movement through walls without flying boots', () => {
                // Arrange
                const wallPosition: GridCoordinate = { row: 1, col: 1 };
                spyOn<any>(privateService, 'isWallTile').and.returnValue(true);
                spyOn<any>(privateService, 'hasFlyingBootsItem').and.returnValue(false);
                pathAnalyzerMock.isValidPositionForPath.and.returnValue(false);

                // Act
                const result = (privateService as any).isValidNextPosition(wallPosition, terrainContext);

                // Assert
                expect(result).toBe(false);
                expect((privateService as any).isWallTile).toHaveBeenCalledWith(wallPosition, terrain);
                expect((privateService as any).hasFlyingBootsItem).toHaveBeenCalled();
                expect(pathAnalyzerMock.isValidPositionForPath).toHaveBeenCalled();
            });
        });

        describe('isWallTile', () => {
            it('should return true when the position has a wall tile', () => {
                // Arrange
                const wallPosition: GridCoordinate = { row: 0, col: 0 };
                const terrain: TerrainTile[][] = [
                    [{ type: TileType.Wall }, { type: TileType.Grass }],
                    [{ type: TileType.Grass }, { type: TileType.Grass }],
                ];
                pathAnalyzerMock.isOutOfBounds.and.returnValue(false);

                // Act
                const result = (privateService as any).isWallTile(wallPosition, terrain);

                // Assert
                expect(result).toBe(true);
                expect(pathAnalyzerMock.isOutOfBounds).toHaveBeenCalledWith(wallPosition, terrain);
            });

            it('should return false when the position has a non-wall tile', () => {
                // Arrange
                const grassPosition: GridCoordinate = { row: 0, col: 0 };
                const terrain: TerrainTile[][] = [
                    [{ type: TileType.Grass }, { type: TileType.Grass }],
                    [{ type: TileType.Grass }, { type: TileType.Grass }],
                ];
                pathAnalyzerMock.isOutOfBounds.and.returnValue(false);

                // Act
                const result = (privateService as any).isWallTile(grassPosition, terrain);

                // Assert
                expect(result).toBe(false);
                expect(pathAnalyzerMock.isOutOfBounds).toHaveBeenCalledWith(grassPosition, terrain);
            });

            it('should return false when the position is out of bounds', () => {
                // Arrange
                const outOfBoundsPosition: GridCoordinate = { row: 5, col: 5 };
                const terrain: TerrainTile[][] = [
                    [{ type: TileType.Wall }, { type: TileType.Grass }],
                    [{ type: TileType.Grass }, { type: TileType.Grass }],
                ];
                pathAnalyzerMock.isOutOfBounds.and.returnValue(true);

                // Act
                const result = (privateService as any).isWallTile(outOfBoundsPosition, terrain);

                // Assert
                expect(result).toBe(false);
                expect(pathAnalyzerMock.isOutOfBounds).toHaveBeenCalledWith(outOfBoundsPosition, terrain);
            });
        });
    });
});
