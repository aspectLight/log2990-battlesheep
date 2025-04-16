/* eslint-disable max-lines */
/* eslint-disable @typescript-eslint/no-explicit-any */

import { TestBed } from '@angular/core/testing';
import { GridCoordinate } from '@app/interfaces/core/coordinate.interface';
import { WorldObject } from '@app/interfaces/game/game-state.interface';
import { TerrainTile } from '@app/interfaces/game/terrain.interface';
import {
    BfsData,
    CandidatePositionParams,
    MovementCalculationParams,
    MovementCalculatorPositionValidationParams,
    PathFindParams,
    WorldMapContext,
} from '@app/interfaces/movement/pathfinding.interface';
import { SessionParticipant } from '@app/interfaces/player/player-state.interface';
import { PathAnalyzerService } from '@app/services/path-analyzer/path-analyzer.service';
import { PathFindingAlgorithmService } from '@app/services/path-finding-algorithm/path-finding-algorithm.service';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';
import { MovementCalculatorService } from './movement-calculator.service';

fdescribe('MovementCalculatorService', () => {
    let service: MovementCalculatorService;
    let pathFinderMock: jasmine.SpyObj<PathFindingAlgorithmService>;
    let pathAnalyzerMock: jasmine.SpyObj<PathAnalyzerService>;

    // Constants
    const BOARD_SIZE = 3;
    const DEFAULT_MAX_POINTS = 3;
    const PATH_COST_1 = 1;
    const PATH_COST_2 = 2;
    const PATH_COST_3 = 3;

    // Test data
    const mockTerrain: TerrainTile[][] = [
        [{ type: TileType.Grass }, { type: TileType.Grass }, { type: TileType.Wall }],
        [{ type: TileType.Grass }, { type: TileType.Wall }, { type: TileType.Grass }],
        [{ type: TileType.Wall }, { type: TileType.Grass }, { type: TileType.Grass }],
    ];

    const mockObjects: WorldObject[] = [];

    const mockMapContext: WorldMapContext = {
        terrain: mockTerrain,
        objects: mockObjects,
    };

    const mockStartPosition: GridCoordinate = { row: 0, col: 0 };
    const mockEndPosition: GridCoordinate = { row: 2, col: 2 };
    const mockPlayers: SessionParticipant[] = [
        {
            playerId: 'player1',
            position: { row: 1, col: 0 },
            hasAbandoned: false,
            // Additional required properties for SessionParticipant
            id: 'player1',
            name: 'Test Player',
            avatar: 'avatar1' as any,
            spawnPoint: { row: 0, col: 0 },
            attributeModifier: 'strength' as any,
            attributes: {} as any,
            maxAttributes: {} as any,
            combatsWon: 0,
            actionsPerRound: 1,
            inventory: [],
        } as SessionParticipant,
    ];

    beforeEach(() => {
        pathFinderMock = jasmine.createSpyObj('PathFindingAlgorithmService', ['findShortestPath']);
        pathAnalyzerMock = jasmine.createSpyObj('PathAnalyzerService', [
            'getTileCost',
            'isPositionOccupiedByPlayer',
            'isOutOfBounds',
            'getPositionKey',
        ]);

        TestBed.configureTestingModule({
            providers: [
                MovementCalculatorService,
                { provide: PathFindingAlgorithmService, useValue: pathFinderMock },
                { provide: PathAnalyzerService, useValue: pathAnalyzerMock },
            ],
        });

        service = TestBed.inject(MovementCalculatorService);

        // Setup default mock behaviors
        pathAnalyzerMock.getTileCost.and.callFake((tile: TerrainTile) => {
            switch (tile.type) {
                case TileType.Grass:
                    return 1;
                case TileType.Wall:
                    return -1;
                case TileType.Water:
                    return 2;
                case TileType.Ice:
                    return 0;
                default:
                    return 1;
            }
        });

        pathAnalyzerMock.isOutOfBounds.and.callFake((pos: GridCoordinate, terrain: TerrainTile[][]) => {
            return pos.row < 0 || pos.col < 0 || pos.row >= terrain.length || pos.col >= terrain[0].length;
        });

        pathAnalyzerMock.getPositionKey.and.callFake((pos: GridCoordinate) => {
            return `${pos.row},${pos.col}`;
        });

        pathAnalyzerMock.isPositionOccupiedByPlayer.and.callFake((pos: GridCoordinate, players: SessionParticipant[]) => {
            return players.some((player) => !player.hasAbandoned && player.position.row === pos.row && player.position.col === pos.col);
        });

        pathFinderMock.findShortestPath.and.returnValue({ path: [mockStartPosition, mockEndPosition], cost: PATH_COST_2 });
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('calculatePossibleMoves', () => {
        it('should return empty array when maxPoints is 0 or less', () => {
            // Arrange
            const params: MovementCalculationParams = {
                mapContext: mockMapContext,
                startPosition: mockStartPosition,
                movementOptions: {
                    maxPoints: 0,
                    avoidPlayers: [],
                },
            };

            // Act
            const result = service.calculatePossibleMoves(params);

            // Assert
            expect(result).toEqual([]);
        });

        it('should call findCandidatePositions and validatePositions with correct parameters', () => {
            // Arrange
            const params: MovementCalculationParams = {
                mapContext: mockMapContext,
                startPosition: mockStartPosition,
                movementOptions: {
                    maxPoints: DEFAULT_MAX_POINTS,
                    avoidPlayers: [],
                },
            };

            // Spy on private methods
            spyOn<any>(service, 'findCandidatePositions').and.returnValue([
                { row: 0, col: 1 },
                { row: 1, col: 0 },
            ]);
            spyOn<any>(service, 'validatePositions').and.returnValue([{ row: 0, col: 1 }]);

            // Act
            const result = service.calculatePossibleMoves(params);

            // Assert
            expect(service['findCandidatePositions']).toHaveBeenCalledWith({
                mapContext: mockMapContext,
                start: mockStartPosition,
                maxPoints: DEFAULT_MAX_POINTS,
            });
            expect(service['validatePositions']).toHaveBeenCalled();
            expect(result).toEqual([{ row: 0, col: 1 }]);
        });
    });

    describe('findPath', () => {
        it('should call pathFinder.findShortestPath with correct parameters', () => {
            // Arrange
            const params: PathFindParams = {
                mapContext: mockMapContext,
                start: mockStartPosition,
                end: mockEndPosition,
                avoidPlayers: mockPlayers,
            };

            // Act
            service.findPath(params);

            // Assert
            expect(pathFinderMock.findShortestPath).toHaveBeenCalledWith({
                terrain: mockTerrain,
                objects: mockObjects,
                start: mockStartPosition,
                destination: mockEndPosition,
                otherPlayers: mockPlayers,
                activePlayer: undefined,
            });
        });

        it('should return path with Infinity cost if no path is found', () => {
            // Arrange
            const params: PathFindParams = {
                mapContext: mockMapContext,
                start: mockStartPosition,
                end: mockEndPosition,
                avoidPlayers: mockPlayers,
            };

            pathFinderMock.findShortestPath.and.returnValue({ path: [], cost: Infinity });

            // Act
            const result = service.findPath(params);

            // Assert
            expect(result).toEqual({ path: [], cost: Infinity });
        });

        it('should calculate correct cost for a valid path', () => {
            // Arrange
            const params: PathFindParams = {
                mapContext: mockMapContext,
                start: mockStartPosition,
                end: mockEndPosition,
                avoidPlayers: [],
            };

            const path = [mockStartPosition, { row: 0, col: 1 }, { row: 1, col: 1 }, mockEndPosition];
            pathFinderMock.findShortestPath.and.returnValue({ path, cost: PATH_COST_3 });

            // Act
            const result = service.findPath(params);

            // Assert
            expect(result.path).toEqual(path);
            // Called for each tile except the start
            const expectedTileCostCalls = path.length - 1;
            expect(pathAnalyzerMock.getTileCost).toHaveBeenCalledTimes(expectedTileCostCalls);
        });
    });

    describe('private methods', () => {
        describe('validatePositions', () => {
            it('should filter out the start position', () => {
                // Arrange
                const candidates = [mockStartPosition, { row: 0, col: 1 }];
                const params: MovementCalculatorPositionValidationParams = {
                    mapContext: mockMapContext,
                    candidates,
                    start: mockStartPosition,
                    options: {
                        maxPoints: DEFAULT_MAX_POINTS,
                        avoidPlayers: [],
                    },
                };

                // Setup the path finding spy to return a valid path
                pathFinderMock.findShortestPath.and.returnValue({
                    path: [mockStartPosition, { row: 0, col: 1 }],
                    cost: PATH_COST_1,
                });

                // Act
                const result = service['validatePositions'](params);

                // Assert
                expect(result).toEqual([{ row: 0, col: 1 }]);
            });

            it('should filter out positions occupied by players if avoidPlayers is provided', () => {
                // Arrange
                const playerPosition = { row: 1, col: 0 };
                const candidates = [playerPosition, { row: 0, col: 1 }];
                const params: MovementCalculatorPositionValidationParams = {
                    mapContext: mockMapContext,
                    candidates,
                    start: mockStartPosition,
                    options: {
                        maxPoints: DEFAULT_MAX_POINTS,
                        avoidPlayers: mockPlayers,
                    },
                };

                // Setup findShortestPath for non-player position
                pathFinderMock.findShortestPath.and.callFake((pathParams) => {
                    if (pathParams.destination.row === 0 && pathParams.destination.col === 1) {
                        return { path: [mockStartPosition, { row: 0, col: 1 }], cost: PATH_COST_1 };
                    }
                    return { path: [], cost: Infinity };
                });

                // Act
                const result = service['validatePositions'](params);

                // Assert
                expect(result).not.toContain(playerPosition);
            });

            it('should filter out positions that require more points than available', () => {
                // Arrange
                const farPosition = { row: 2, col: 2 };
                const nearPosition = { row: 0, col: 1 };
                const candidates = [nearPosition, farPosition];
                const params: MovementCalculatorPositionValidationParams = {
                    mapContext: mockMapContext,
                    candidates,
                    start: mockStartPosition,
                    options: {
                        maxPoints: PATH_COST_1,
                        avoidPlayers: [],
                    },
                };

                // Use spy to intercept findPath and return different values based on the destination
                spyOn(service, 'findPath').and.callFake((findPathParams: PathFindParams) => {
                    const destRow = findPathParams.end.row;
                    const destCol = findPathParams.end.col;

                    if (destRow === nearPosition.row && destCol === nearPosition.col) {
                        return { path: [mockStartPosition, nearPosition], cost: PATH_COST_1 };
                    } else if (destRow === farPosition.row && destCol === farPosition.col) {
                        return { path: [mockStartPosition, nearPosition, { row: 1, col: 1 }, farPosition], cost: PATH_COST_3 };
                    }
                    return { path: [], cost: Infinity };
                });

                // Act
                const result = service['validatePositions'](params);

                // Assert
                expect(result).toEqual([nearPosition]);
                expect(result).not.toContain(farPosition);
            });

            it('should include positions where path cost equals maxPoints', () => {
                // Arrange
                const targetPosition = { row: 0, col: 1 };
                const candidates = [targetPosition];
                const maxPointsEqualToCost = PATH_COST_1;
                const params: MovementCalculatorPositionValidationParams = {
                    mapContext: mockMapContext,
                    candidates,
                    start: mockStartPosition,
                    options: {
                        maxPoints: maxPointsEqualToCost,
                        avoidPlayers: [],
                    },
                };

                spyOn(service, 'findPath').and.returnValue({
                    path: [mockStartPosition, targetPosition],
                    cost: maxPointsEqualToCost,
                });

                // Act
                const result = service['validatePositions'](params);

                // Assert
                expect(result).toContain(targetPosition);
                expect(result.length).toBe(1);
            });
        });

        describe('findCandidatePositions', () => {
            it('should call initializeBfs and performBfs with correct parameters', () => {
                // Arrange
                const params: CandidatePositionParams = {
                    mapContext: mockMapContext,
                    start: mockStartPosition,
                    maxPoints: DEFAULT_MAX_POINTS,
                };

                const mockBfsData: BfsData = {
                    visitedPositions: new Set<string>(),
                    costToReach: new Map<string, number>(),
                    reachablePositions: [mockStartPosition],
                    queue: [[mockStartPosition, 0]],
                };

                spyOn<any>(service, 'initializeBfs').and.returnValue(mockBfsData);
                spyOn<any>(service, 'performBfs').and.returnValue([mockStartPosition, { row: 0, col: 1 }]);

                // Act
                const result = service['findCandidatePositions'](params);

                // Assert
                expect(service['initializeBfs']).toHaveBeenCalledWith(mockStartPosition);
                expect(service['performBfs']).toHaveBeenCalledWith(mockMapContext, mockBfsData, DEFAULT_MAX_POINTS);
                expect(result).toEqual([mockStartPosition, { row: 0, col: 1 }]);
            });
        });

        describe('initializeBfs', () => {
            it('should initialize BFS data structure correctly', () => {
                // Act
                const result = service['initializeBfs'](mockStartPosition);

                // Assert
                expect(result.visitedPositions.size).toBe(1);
                expect(result.visitedPositions.has('0,0')).toBeTrue();
                expect(result.costToReach.get('0,0')).toBe(0);
                expect(result.reachablePositions).toEqual([mockStartPosition]);
                expect(result.queue).toEqual([[mockStartPosition, 0]]);
            });
        });

        describe('performBfs', () => {
            it('should explore reachable positions within maxPoints', () => {
                // Arrange
                const mockBfsData: BfsData = {
                    visitedPositions: new Set<string>(['0,0']),
                    costToReach: new Map<string, number>([['0,0', 0]]),
                    reachablePositions: [mockStartPosition],
                    queue: [[mockStartPosition, 0]],
                };

                // Mock necessary behaviors for BFS
                pathAnalyzerMock.isOutOfBounds.and.callFake((pos: GridCoordinate) => {
                    return pos.row < 0 || pos.col < 0 || pos.row >= BOARD_SIZE || pos.col >= BOARD_SIZE;
                });

                // Spy on processBfsPosition to verify it's called correctly
                spyOn<any>(service, 'processBfsPosition');
                spyOn<any>(service, 'isPositionBlocked').and.callFake((pos: GridCoordinate) => {
                    // Only the walls in our mock terrain are blocked
                    if (pos.row === 0 && pos.col === 2) return true;
                    if (pos.row === 1 && pos.col === 1) return true;
                    if (pos.row === 2 && pos.col === 0) return true;
                    return false;
                });

                // Act
                service['performBfs'](mockMapContext, mockBfsData, PATH_COST_2);

                // Assert - should have processed 2 valid neighboring positions (east and south)
                expect(service['processBfsPosition']).toHaveBeenCalledTimes(2);
            });

            it('should not process a position if total cost exceeds maxPoints', () => {
                // Arrange
                const limitedMaxPoints = 0;
                const startPos: GridCoordinate = { row: 0, col: 0 };
                const neighborPos: GridCoordinate = { row: 0, col: 1 }; // Cost is 1

                // Simplified terrain for this test
                const simpleTerrain: TerrainTile[][] = [[{ type: TileType.Grass }, { type: TileType.Grass }]];
                const simpleMapContext: WorldMapContext = { terrain: simpleTerrain, objects: [] };

                const bfsData: BfsData = {
                    visitedPositions: new Set<string>(['0,0']),
                    costToReach: new Map<string, number>([['0,0', 0]]),
                    reachablePositions: [startPos],
                    queue: [[startPos, 0]],
                };

                pathAnalyzerMock.isOutOfBounds.and.callFake((pos: GridCoordinate) => {
                    return pos.row < 0 || pos.col < 0 || pos.row >= 1 || pos.col >= 2;
                });
                spyOn<any>(service, 'processBfsPosition');
                spyOn<any>(service, 'isPositionBlocked').and.returnValue(false);

                // Act
                service['performBfs'](simpleMapContext, bfsData, limitedMaxPoints);

                // Assert
                // Check that processBfsPosition was NOT called for the neighbor {0, 1}
                // because the cost (1) exceeds maxPoints (0)
                const processCalls = (service['processBfsPosition'] as jasmine.Spy).calls.all();
                const calledForNeighbor = processCalls.some((call) => call.args[0].row === neighborPos.row && call.args[0].col === neighborPos.col);
                expect(calledForNeighbor).toBeFalse();
            });

            it('should skip positions with negative tile cost', () => {
                // Arrange
                const startPos: GridCoordinate = { row: 0, col: 0 };

                // Setup terrain with mocked getTileCost behavior
                const testTerrain: TerrainTile[][] = [[{ type: TileType.Grass }, { type: TileType.Water }]];

                const mapContext: WorldMapContext = {
                    terrain: testTerrain,
                    objects: [],
                };

                const bfsData: BfsData = {
                    visitedPositions: new Set<string>(['0,0']),
                    costToReach: new Map<string, number>([['0,0', 0]]),
                    reachablePositions: [startPos],
                    queue: [[startPos, 0]],
                };

                // Modify the behavior of isPositionBlocked to always return false
                // so we can isolate the negative tile cost condition
                spyOn<any>(service, 'isPositionBlocked').and.returnValue(false);

                // Set up getTileCost to return -1 for water tiles only
                const originalGetTileCost = pathAnalyzerMock.getTileCost;
                pathAnalyzerMock.getTileCost.and.callFake((tile: TerrainTile) => {
                    if (tile && tile.type === TileType.Water) {
                        return -1;
                    }
                    return 1;
                });

                // Make isOutOfBounds return false for any position
                pathAnalyzerMock.isOutOfBounds.and.returnValue(false);

                // Spy on processBfsPosition to track calls
                spyOn<any>(service, 'processBfsPosition');

                // Override the directions to only go east (to position with Water)
                spyOn<any>(service, 'getDirections').and.returnValue([
                    { row: 0, col: 1 }, // Only go east
                ]);

                // Act
                service['performBfs'](mapContext, bfsData, DEFAULT_MAX_POINTS);

                // Assert
                // processBfsPosition should not be called at all since the only
                // neighbor has a negative cost
                expect(service['processBfsPosition']).not.toHaveBeenCalled();

                // Restore original behaviors
                pathAnalyzerMock.getTileCost = originalGetTileCost;
            });
        });

        describe('processBfsPosition', () => {
            it('should add a position to the reachable positions if not already visited with lower cost', () => {
                // Arrange
                const position: GridCoordinate = { row: 0, col: 1 };
                const mockBfsData: BfsData = {
                    visitedPositions: new Set<string>(),
                    costToReach: new Map<string, number>(),
                    reachablePositions: [],
                    queue: [],
                };

                // Act
                service['processBfsPosition'](position, PATH_COST_1, DEFAULT_MAX_POINTS, mockBfsData);

                // Assert
                expect(mockBfsData.visitedPositions.has('0,1')).toBeTrue();
                expect(mockBfsData.costToReach.get('0,1')).toBe(PATH_COST_1);
                expect(mockBfsData.reachablePositions).toContain(position);
                expect(mockBfsData.queue).toEqual([[position, PATH_COST_1]]);
            });

            it('should not add a position to the queue if the cost equals maxPoints', () => {
                // Arrange
                const position: GridCoordinate = { row: 0, col: 1 };
                const mockBfsData: BfsData = {
                    visitedPositions: new Set<string>(),
                    costToReach: new Map<string, number>(),
                    reachablePositions: [],
                    queue: [],
                };

                // Act
                service['processBfsPosition'](position, DEFAULT_MAX_POINTS, DEFAULT_MAX_POINTS, mockBfsData);

                // Assert
                expect(mockBfsData.visitedPositions.has('0,1')).toBeTrue();
                expect(mockBfsData.costToReach.get('0,1')).toBe(DEFAULT_MAX_POINTS);
                expect(mockBfsData.reachablePositions).toContain(position);
                expect(mockBfsData.queue).toEqual([]);
            });

            it('should not update a position if already visited with a lower cost', () => {
                // Arrange
                const position: GridCoordinate = { row: 0, col: 1 };
                const mockBfsData: BfsData = {
                    visitedPositions: new Set<string>(['0,1']),
                    costToReach: new Map<string, number>([['0,1', PATH_COST_1]]),
                    reachablePositions: [position],
                    queue: [],
                };

                // Act
                service['processBfsPosition'](position, PATH_COST_2, DEFAULT_MAX_POINTS, mockBfsData);

                // Assert
                expect(mockBfsData.costToReach.get('0,1')).toBe(PATH_COST_1); // Should keep the lower cost
                expect(mockBfsData.reachablePositions.filter((p) => p.row === position.row && p.col === position.col).length).toBe(1); // Should not add duplicate
            });

            it('should update a position if already visited but with a higher cost', () => {
                // Arrange
                const position: GridCoordinate = { row: 0, col: 1 };
                const mockBfsData: BfsData = {
                    visitedPositions: new Set<string>(['0,1']),
                    costToReach: new Map<string, number>([['0,1', PATH_COST_3]]),
                    reachablePositions: [position],
                    queue: [],
                };

                // Act
                service['processBfsPosition'](position, PATH_COST_1, DEFAULT_MAX_POINTS, mockBfsData);

                // Assert
                expect(mockBfsData.costToReach.get('0,1')).toBe(PATH_COST_1); // Should update to lower cost
                expect(mockBfsData.reachablePositions).toContain(position);
                expect(mockBfsData.queue).toEqual([[position, PATH_COST_1]]); // Should add to queue with new cost
            });
        });

        describe('getDirections', () => {
            it('should return the four cardinal directions', () => {
                // Act
                const directions = service['getDirections']();

                // Assert
                expect(directions).toEqual([
                    { row: -1, col: 0 }, // North
                    { row: 0, col: 1 }, // East
                    { row: 1, col: 0 }, // South
                    { row: 0, col: -1 }, // West
                ]);
            });
        });

        describe('isPositionOccupied', () => {
            it('should call pathAnalyzer.isPositionOccupiedByPlayer with correct parameters', () => {
                // Arrange
                const position: GridCoordinate = { row: 1, col: 0 };

                // Act
                service['isPositionOccupied'](position, mockPlayers);

                // Assert
                expect(pathAnalyzerMock.isPositionOccupiedByPlayer).toHaveBeenCalledWith(position, mockPlayers);
            });
        });

        describe('isPositionBlocked', () => {
            it('should return true if position is out of bounds', () => {
                // Arrange
                const outOfBoundsPosition: GridCoordinate = { row: -1, col: 0 };
                pathAnalyzerMock.isOutOfBounds.and.returnValue(true);

                // Act
                const result = service['isPositionBlocked'](outOfBoundsPosition, mockTerrain);

                // Assert
                expect(result).toBeTrue();
            });

            it('should return true if tile cost is negative', () => {
                // Arrange
                const wallPosition: GridCoordinate = { row: 0, col: 2 }; // Wall in our mock terrain
                pathAnalyzerMock.isOutOfBounds.and.returnValue(false);

                // Act
                const result = service['isPositionBlocked'](wallPosition, mockTerrain);

                // Assert
                expect(result).toBeTrue();
            });

            it('should return false for traversable positions', () => {
                // Arrange
                const grassPosition: GridCoordinate = { row: 0, col: 0 }; // Grass in our mock terrain
                pathAnalyzerMock.isOutOfBounds.and.returnValue(false);

                // Act
                const result = service['isPositionBlocked'](grassPosition, mockTerrain);

                // Assert
                expect(result).toBeFalse();
            });

            it('should return false for wall tiles when player has flying boots', () => {
                // Arrange
                const wallPosition: GridCoordinate = { row: 0, col: 2 }; // Wall in our mock terrain
                pathAnalyzerMock.isOutOfBounds.and.returnValue(false);
                spyOn<any>(service, 'hasFlyingBootsItem').and.returnValue(true);

                // Act
                const result = service['isPositionBlocked'](wallPosition, mockTerrain);

                // Assert
                expect(result).toBeFalse();
            });
        });

        describe('hasFlyingBootsItem', () => {
            it('should check if inventory includes flying boots', () => {
                // We need to mock the private inventoryService
                const inventoryServiceMock = jasmine.createSpyObj('PlayerInventoryService', ['getInventoryItemTypes']);
                inventoryServiceMock.getInventoryItemTypes.and.returnValue([ItemType.FlyingBoots]);

                // Use reflection to set the private field
                (service as any).inventoryService = inventoryServiceMock;

                // Act
                const result = service['hasFlyingBootsItem']();

                // Assert
                expect(result).toBeTrue();
                expect(inventoryServiceMock.getInventoryItemTypes).toHaveBeenCalled();
            });

            it('should return false when inventory does not include flying boots', () => {
                // We need to mock the private inventoryService
                const inventoryServiceMock = jasmine.createSpyObj('PlayerInventoryService', ['getInventoryItemTypes']);
                inventoryServiceMock.getInventoryItemTypes.and.returnValue([ItemType.Potion]);

                // Use reflection to set the private field
                (service as any).inventoryService = inventoryServiceMock;

                // Act
                const result = service['hasFlyingBootsItem']();

                // Assert
                expect(result).toBeFalse();
                expect(inventoryServiceMock.getInventoryItemTypes).toHaveBeenCalled();
            });
        });
    });
});
