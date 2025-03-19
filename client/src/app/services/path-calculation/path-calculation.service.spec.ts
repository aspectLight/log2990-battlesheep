// import { TestBed } from '@angular/core/testing';
// import { Position } from '@app/interfaces/game.interface';
// import { PathCalculationService } from './path-calculation.service';

// const EXPECTED_PATH_LENGTH_MULTIPLE = 3;
// const EXPECTED_COST_MULTIPLE = 2;
// const EXPECTED_PATH_LENGTH_OBSTACLES = 5;
// const EXPECTED_COST_OBSTACLES = 4;
// const EXPECTED_COMPLEX_PATH_COST = 4;

// describe('PathCalculationService', () => {
//     let service: PathCalculationService;

//     beforeEach(() => {
//         TestBed.configureTestingModule({
//             providers: [PathCalculationService],
//         });
//         service = TestBed.inject(PathCalculationService);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('findShortestPath', () => {
//         it('should return path with single position when start equals destination', () => {
//             const position: Position = { row: 0, col: 0 };
//             const result = service.findShortestPath(position, position, [position]);
//             expect(result.path).toEqual([position]);
//             expect(result.cost).toBe(0);
//         });

//         it('should return empty path when destination is not in valid positions', () => {
//             const start: Position = { row: 0, col: 0 };
//             const destination: Position = { row: 1, col: 1 };
//             const validPositions: Position[] = [start];
//             const result = service.findShortestPath(start, destination, validPositions);
//             expect(result.path).toEqual([]);
//             expect(result.cost).toBe(Infinity);
//         });

//         it('should find direct path between adjacent positions', () => {
//             const start: Position = { row: 0, col: 0 };
//             const destination: Position = { row: 0, col: 1 };
//             const validPositions: Position[] = [start, destination];
//             const result = service.findShortestPath(start, destination, validPositions);
//             expect(result.path).toEqual([start, destination]);
//             expect(result.cost).toBe(1);
//         });

//         it('should find path with multiple steps', () => {
//             const start: Position = { row: 0, col: 0 };
//             const destination: Position = { row: 2, col: 2 };
//             const validPositions: Position[] = [start, { row: 0, col: 1 }, { row: 1, col: 1 }, { row: 2, col: 1 }, destination];
//             const result = service.findShortestPath(start, destination, validPositions);
//             expect(result.path.length).toBeGreaterThan(0);
//             expect(result.cost).toBe(result.path.length - 1);
//         });

//         it('should return empty path when no valid path exists', () => {
//             const start: Position = { row: 0, col: 0 };
//             const destination: Position = { row: 2, col: 2 };
//             const validPositions: Position[] = [start, { row: 0, col: 1 }, destination];
//             const result = service.findShortestPath(start, destination, validPositions);
//             expect(result.path).toEqual([]);
//             expect(result.cost).toBe(Infinity);
//         });

//         it('should find shortest path when multiple paths exist', () => {
//             const start: Position = { row: 0, col: 0 };
//             const destination: Position = { row: 1, col: 1 };
//             const validPositions: Position[] = [start, { row: 0, col: 1 }, { row: 1, col: 0 }, destination];
//             const result = service.findShortestPath(start, destination, validPositions);
//             expect(result.path.length).toBe(EXPECTED_PATH_LENGTH_MULTIPLE);
//             expect(result.cost).toBe(EXPECTED_COST_MULTIPLE);
//         });

//         it('should handle path finding with obstacles', () => {
//             const start: Position = { row: 0, col: 0 };
//             const destination: Position = { row: 2, col: 0 };
//             const validPositions: Position[] = [start, { row: 0, col: 1 }, { row: 1, col: 1 }, { row: 2, col: 1 }, { row: 2, col: 0 }];
//             const result = service.findShortestPath(start, destination, validPositions);
//             expect(result.path.length).toBe(EXPECTED_PATH_LENGTH_OBSTACLES);
//             expect(result.cost).toBe(EXPECTED_COST_OBSTACLES);
//         });

//         it('should handle edge case with empty valid positions', () => {
//             const start: Position = { row: 0, col: 0 };
//             const destination: Position = { row: 1, col: 1 };
//             const result = service.findShortestPath(start, destination, []);
//             expect(result.path).toEqual([]);
//             expect(result.cost).toBe(Infinity);
//         });

//         it('should handle path finding with all directions', () => {
//             const start: Position = { row: 1, col: 1 };
//             const destination: Position = { row: 2, col: 2 };
//             const validPositions: Position[] = [start, { row: 1, col: 2 }, { row: 2, col: 1 }, { row: 2, col: 2 }];
//             const result = service.findShortestPath(start, destination, validPositions);
//             expect(result.path.length).toBe(EXPECTED_PATH_LENGTH_MULTIPLE);
//             expect(result.cost).toBe(EXPECTED_COST_MULTIPLE);
//         });

//         it('should handle revisiting start position with better cost', () => {
//             const start: Position = { row: 0, col: 0 };
//             const destination: Position = { row: 1, col: 0 };
//             const validPositions: Position[] = [
//                 start,
//                 { row: 0, col: 1 },
//                 { row: 1, col: 1 },
//                 destination,
//                 { row: 0, col: 0 }, // Revisit start position
//             ];
//             const result = service.findShortestPath(start, destination, validPositions);
//             expect(result.path[0]).toEqual(start);
//             expect(result.path[result.path.length - 1]).toEqual(destination);
//             expect(result.cost).toBe(result.path.length - 1);
//         });

//         it('should handle disconnected path reconstruction', () => {
//             const start: Position = { row: 0, col: 0 };
//             const destination: Position = { row: 2, col: 2 };
//             const validPositions: Position[] = [
//                 start,
//                 { row: 1, col: 1 }, // Point intermédiaire sans connexion
//                 destination,
//             ];
//             const result = service.findShortestPath(start, destination, validPositions);
//             expect(result.path).toEqual([]);
//             expect(result.cost).toBe(Infinity);
//         });

//         it('should handle invalid path reconstruction', () => {
//             const start: Position = { row: 0, col: 0 };
//             const destination: Position = { row: 2, col: 2 };
//             const validPositions: Position[] = [start, { row: 0, col: 1 }, { row: 1, col: 1 }, destination];
//             const result = service.findShortestPath(start, destination, validPositions);
//             expect(result.path).toEqual([]);
//             expect(result.cost).toBe(Infinity);
//         });

//         it('should handle path with previously visited position having better cost', () => {
//             const start: Position = { row: 0, col: 0 };
//             const midPoint: Position = { row: 1, col: 1 };
//             const destination: Position = { row: 2, col: 2 };
//             const validPositions: Position[] = [
//                 start,
//                 midPoint,
//                 { row: 0, col: 1 },
//                 { row: 1, col: 0 },
//                 { row: 1, col: 2 },
//                 { row: 2, col: 1 },
//                 destination,
//             ];
//             const result = service.findShortestPath(start, destination, validPositions);
//             expect(result.path).toContain(midPoint);
//             expect(result.cost).toBe(EXPECTED_COMPLEX_PATH_COST);
//         });

//         it('should skip already visited non-start positions', () => {
//             const start: Position = { row: 0, col: 0 };
//             const midPoint: Position = { row: 1, col: 1 };
//             const destination: Position = { row: 2, col: 2 };
//             const validPositions: Position[] = [
//                 start,
//                 { row: 0, col: 1 },
//                 midPoint,
//                 { row: 1, col: 2 },
//                 midPoint, // Position répétée pour forcer le continue
//                 { row: 2, col: 1 },
//                 destination,
//             ];
//             const result = service.findShortestPath(start, destination, validPositions);
//             // Vérifie que le midPoint n'apparaît qu'une seule fois dans le chemin
//             const midPointCount = result.path.filter((pos) => pos.row === midPoint.row && pos.col === midPoint.col).length;
//             expect(midPointCount).toBe(1);
//             expect(result.path).toContain(midPoint);
//         });

//         it('should break path reconstruction when previous position is missing', () => {
//             const start: Position = { row: 0, col: 0 };
//             const destination: Position = { row: 2, col: 2 };
//             const validPositions: Position[] = [
//                 start,
//                 { row: 1, col: 1 }, // Point intermédiaire
//                 { row: 2, col: 1 }, // Point qui crée un gap dans le chemin
//                 destination,
//             ];
//             const result = service.findShortestPath(start, destination, validPositions);
//             expect(result.path).toEqual([]);
//             expect(result.cost).toBe(Infinity);
//         });
//     });

//     // Test private methods through public interface
//     describe('private methods behavior', () => {
//         it('should handle position comparison correctly through path finding', () => {
//             const start: Position = { row: 0, col: 0 };
//             const samePosition: Position = { row: 0, col: 0 };
//             const result = service.findShortestPath(start, samePosition, [start]);
//             expect(result.path).toEqual([start]);
//         });

//         it('should handle position key generation correctly through path finding', () => {
//             const start: Position = { row: 0, col: 0 };
//             const destination: Position = { row: 0, col: 1 };
//             const validPositions: Position[] = [
//                 start,
//                 destination,
//                 { row: 0, col: 1 }, // Duplicate position
//             ];
//             const result = service.findShortestPath(start, destination, validPositions);
//             expect(result.path).toEqual([start, destination]);
//         });
//     });
// });
