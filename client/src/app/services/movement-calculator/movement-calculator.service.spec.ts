/* eslint-disable max-lines */
/* import { TestBed } from '@angular/core/testing';
import { GridCoordinate, TerrainTile, WorldObject } from '@app/interfaces/game.interface';
import { MovementCalculationParams, PathFindParams, WorldMapContext } from '@app/interfaces/movement.interface';
import { SessionParticipant } from '@app/interfaces/player.interface';
import { PathAnalyzerService } from '@app/services/path-analyzer/path-analyzer.service';
import { PathFindingAlgorithmService } from '@app/services/path-finding-algorithm/path-finding-algorithm.service';
import { TileType } from '@common/enums/tile.enum';
import { MovementCalculatorService } from './movement-calculator.service';

fdescribe('MovementCalculatorService', () => {
    let service: MovementCalculatorService;
    let pathFinderSpy: jasmine.SpyObj<PathFindingAlgorithmService>;
    let gridPositionSpy: jasmine.SpyObj<PathAnalyzerService>;

    const GRASS_TILE_COST = 1;
    const WATER_TILE_COST = 2;
    const BLOCKED_TILE_COST = -1;
    const GRASS_PATH_COST = 3; // 1 + 1 + 1 for three grass tiles
    const MIXED_PATH_COST = 4; // 1 (grass) + 1 (grass) + 2 (water)

    const mockTerrain: TerrainTile[][] = [
        [{ type: TileType.Grass }, { type: TileType.Grass }],
        [{ type: TileType.Grass }, { type: TileType.Water }],
    ];

    const mockObjects: WorldObject[] = [];
    const mockPlayers: SessionParticipant[] = [{ id: '1', position: { row: 0, col: 0 }, hasAbandoned: false } as SessionParticipant];

    const mockMapContext: WorldMapContext = {
        terrain: mockTerrain,
        objects: mockObjects,
    };

    beforeEach(() => {
        pathFinderSpy = jasmine.createSpyObj('PathFindingAlgorithmService', ['findShortestPath']);
        gridPositionSpy = jasmine.createSpyObj('PathAnalyzerService', [
            'getTileCost',
            'getPositionKey',
            'isOutOfBounds',
            'isPositionOccupiedByPlayer',
        ]);

        TestBed.configureTestingModule({
            providers: [
                MovementCalculatorService,
                { provide: PathFindingAlgorithmService, useValue: pathFinderSpy },
                { provide: PathAnalyzerService, useValue: gridPositionSpy },
            ],
        });

        service = TestBed.inject(MovementCalculatorService);

        // Default spy implementations
        gridPositionSpy.getTileCost.and.callFake((tile: TerrainTile) => {
            switch (tile.type) {
                case TileType.Water:
                    return WATER_TILE_COST;
                case TileType.Grass:
                    return GRASS_TILE_COST;
                default:
                    return BLOCKED_TILE_COST;
            }
        });
        gridPositionSpy.getPositionKey.and.callFake((pos: GridCoordinate) => `${pos.row},${pos.col}`);
        gridPositionSpy.isOutOfBounds.and.returnValue(false);
        gridPositionSpy.isPositionOccupiedByPlayer.and.returnValue(false);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('calculatePossibleMoves', () => {
        it('should return empty array when maxPoints is 0', () => {
            const params: MovementCalculationParams = {
                mapContext: mockMapContext,
                startPosition: { row: 0, col: 0 },
                movementOptions: { maxPoints: 0 },
            };

            const result = service.calculatePossibleMoves(params);
            expect(result).toEqual([]);
        });

        it('should return empty array when maxPoints is negative', () => {
            const params: MovementCalculationParams = {
                mapContext: mockMapContext,
                startPosition: { row: 0, col: 0 },
                movementOptions: { maxPoints: -1 },
            };

            const result = service.calculatePossibleMoves(params);
            expect(result).toEqual([]);
        });

        it('should calculate possible moves within movement points', () => {
            const startPos = { row: 0, col: 0 };
            const params: MovementCalculationParams = {
                mapContext: mockMapContext,
                startPosition: startPos,
                movementOptions: { maxPoints: 2 },
            };

            pathFinderSpy.findShortestPath.and.returnValue({ path: [{ row: 1, col: 0 }], cost: GRASS_TILE_COST });

            const result = service.calculatePossibleMoves(params);
            expect(result.length).toBeGreaterThan(0);
            expect(result.every((pos) => pos.row !== startPos.row || pos.col !== startPos.col)).toBeTrue();
        });

        it('should not include positions occupied by players when avoidPlayers is true', () => {
            const occupiedPos = { row: 1, col: 0 };
            gridPositionSpy.isPositionOccupiedByPlayer.and.callFake(
                (pos: GridCoordinate) => pos.row === occupiedPos.row && pos.col === occupiedPos.col,
            );

            const params: MovementCalculationParams = {
                mapContext: mockMapContext,
                startPosition: { row: 0, col: 0 },
                movementOptions: { maxPoints: 2, avoidPlayers: mockPlayers },
            };

            pathFinderSpy.findShortestPath.and.returnValue({ path: [occupiedPos], cost: GRASS_TILE_COST });

            const result = service.calculatePossibleMoves(params);
            expect(result.some((pos) => pos.row === occupiedPos.row && pos.col === occupiedPos.col)).toBeFalse();
        });

        it('should handle multiple occupied positions', () => {
            const occupiedPositions = [
                { row: 1, col: 0 },
                { row: 0, col: 1 },
            ];
            gridPositionSpy.isPositionOccupiedByPlayer.and.callFake((pos: GridCoordinate) =>
                occupiedPositions.some((occupied) => occupied.row === pos.row && occupied.col === pos.col),
            );

            const params: MovementCalculationParams = {
                mapContext: mockMapContext,
                startPosition: { row: 0, col: 0 },
                movementOptions: { maxPoints: 2, avoidPlayers: mockPlayers },
            };

            pathFinderSpy.findShortestPath.and.returnValue({ path: [occupiedPositions[0]], cost: GRASS_TILE_COST });

            const result = service.calculatePossibleMoves(params);
            expect(result.some((pos) => occupiedPositions.some((occupied) => occupied.row === pos.row && occupied.col === pos.col))).toBeFalse();
        });
    });

    describe('findPath', () => {
        it('should return empty path with infinite cost when no path is found', () => {
            const params: PathFindParams = {
                mapContext: mockMapContext,
                start: { row: 0, col: 0 },
                end: { row: 1, col: 1 },
                avoidPlayers: [],
            };

            pathFinderSpy.findShortestPath.and.returnValue({ path: [], cost: 0 });

            const result = service.findPath(params);
            expect(result).toEqual({ path: [], cost: Infinity });
        });

        it('should calculate path cost correctly', () => {
            const path = [
                { row: 0, col: 0 },
                { row: 0, col: 1 },
                { row: 1, col: 1 },
            ];

            const params: PathFindParams = {
                mapContext: mockMapContext,
                start: path[0],
                end: path[2],
                avoidPlayers: [],
            };

            pathFinderSpy.findShortestPath.and.returnValue({ path, cost: 0 });

            const result = service.findPath(params);
            expect(result.path).toEqual(path);
            expect(result.cost).toBe(GRASS_PATH_COST); // 1 + 1 + 1 for grass tiles
        });

        it('should handle different terrain costs', () => {
            const path = [
                { row: 0, col: 0 },
                { row: 1, col: 0 },
                { row: 1, col: 1 },
            ];

            const params: PathFindParams = {
                mapContext: mockMapContext,
                start: path[0],
                end: path[2],
                avoidPlayers: [],
            };

            pathFinderSpy.findShortestPath.and.returnValue({ path, cost: 0 });

            const result = service.findPath(params);
            expect(result.path).toEqual(path);
            expect(result.cost).toBe(MIXED_PATH_COST); // 1 (grass) + 1 (grass) + 2 (water)
        });

        it('should handle path with blocked tiles', () => {
            const path = [
                { row: 0, col: 0 },
                { row: 1, col: 0 },
                { row: 1, col: 1 },
            ];

            gridPositionSpy.getTileCost.and.callFake((tile: TerrainTile) => (tile.type === TileType.Water ? BLOCKED_TILE_COST : GRASS_TILE_COST));

            const params: PathFindParams = {
                mapContext: mockMapContext,
                start: path[0],
                end: path[2],
                avoidPlayers: [],
            };

            pathFinderSpy.findShortestPath.and.returnValue({ path, cost: 0 });

            const result = service.findPath(params);
            expect(result.path).toEqual(path);
            expect(result.cost).toBe(GRASS_PATH_COST - 1); // 1 (grass) + 1 (grass) + blocked (water)
        });
    });

    describe('private methods', () => {
        describe('validatePositions', () => {
            it('should handle blocked positions correctly', () => {
                const blockedPos = { row: 1, col: 1 };
                gridPositionSpy.getTileCost.and.callFake((tile: TerrainTile) => (tile.type === TileType.Water ? BLOCKED_TILE_COST : GRASS_TILE_COST));

                const params: MovementCalculationParams = {
                    mapContext: mockMapContext,
                    startPosition: { row: 0, col: 0 },
                    movementOptions: { maxPoints: 2 },
                };

                const result = service.calculatePossibleMoves(params);
                expect(result.some((pos) => pos.row === blockedPos.row && pos.col === blockedPos.col)).toBeFalse();
            });

            it('should handle out of bounds positions correctly', () => {
                const outOfBoundsPos = { row: 2, col: 0 };
                gridPositionSpy.isOutOfBounds.and.callFake(
                    (pos: GridCoordinate) => pos.row >= mockTerrain.length || pos.col >= mockTerrain[0].length,
                );

                const params: MovementCalculationParams = {
                    mapContext: mockMapContext,
                    startPosition: { row: 0, col: 0 },
                    movementOptions: { maxPoints: 2 },
                };

                const result = service.calculatePossibleMoves(params);
                expect(result.some((pos) => pos.row === outOfBoundsPos.row && pos.col === outOfBoundsPos.col)).toBeFalse();
            });

            it('should skip start position in validation', () => {
                const startPos = { row: 0, col: 0 };
                const params: MovementCalculationParams = {
                    mapContext: mockMapContext,
                    startPosition: startPos,
                    movementOptions: { maxPoints: 2 },
                };

                pathFinderSpy.findShortestPath.and.returnValue({ path: [startPos], cost: 0 });

                const result = service.calculatePossibleMoves(params);
                expect(result.some((pos) => pos.row === startPos.row && pos.col === startPos.col)).toBeFalse();
            });
        });

        describe('findCandidatePositions', () => {
            it('should find all reachable positions within maxPoints', () => {
                const startPos = { row: 0, col: 0 };
                const params: MovementCalculationParams = {
                    mapContext: mockMapContext,
                    startPosition: startPos,
                    movementOptions: { maxPoints: 2 },
                };

                const result = service.calculatePossibleMoves(params);
                expect(result.length).toBeGreaterThan(0);
                expect(result.every((pos) => pos.row !== startPos.row || pos.col !== startPos.col)).toBeTrue();
            });

            it('should handle positions with different costs', () => {
                const startPos = { row: 0, col: 0 };
                const params: MovementCalculationParams = {
                    mapContext: mockMapContext,
                    startPosition: startPos,
                    movementOptions: { maxPoints: 3 },
                };

                const result = service.calculatePossibleMoves(params);
                expect(result.length).toBeGreaterThan(0);
                expect(result.every((pos) => pos.row !== startPos.row || pos.col !== startPos.col)).toBeTrue();
            });
        });

        describe('isPositionBlocked', () => {
            it('should return true for out of bounds positions', () => {
                const serviceAny = service as unknown;
                const outOfBoundsPos = { row: 2, col: 0 };
                gridPositionSpy.isOutOfBounds.and.returnValue(true);

                const result = serviceAny.isPositionBlocked(outOfBoundsPos, mockTerrain);
                expect(result).toBeTrue();
            });

            it('should return true for positions with negative cost', () => {
                const serviceAny = service as unknown;
                const blockedPos = { row: 1, col: 1 };
                gridPositionSpy.getTileCost.and.returnValue(BLOCKED_TILE_COST);

                const result = serviceAny.isPositionBlocked(blockedPos, mockTerrain);
                expect(result).toBeTrue();
            });

            it('should return false for valid positions', () => {
                const serviceAny = service as unknown;
                const validPos = { row: 0, col: 0 };
                gridPositionSpy.getTileCost.and.returnValue(GRASS_TILE_COST);

                const result = serviceAny.isPositionBlocked(validPos, mockTerrain);
                expect(result).toBeFalse();
            });
        });

        describe('isPositionOccupied', () => {
            it('should delegate to gridPosition service', () => {
                const serviceAny = service as unknown;
                const pos = { row: 0, col: 0 };
                gridPositionSpy.isPositionOccupiedByPlayer.and.returnValue(true);

                const result = serviceAny.isPositionOccupied(pos, mockPlayers);
                expect(result).toBeTrue();
                expect(gridPositionSpy.isPositionOccupiedByPlayer).toHaveBeenCalledWith(pos, mockPlayers);
            });
        });
    });
});
*/
