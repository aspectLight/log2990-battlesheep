// import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
// import { TerrainTile, WorldObject } from '@app/modules/live-session/models/world-map.model';
// import { ItemType } from '@common/enums/item.enum';
// import { TileType } from '@common/enums/tile.enum';
// import { Logger } from '@nestjs/common';
// import { Test, TestingModule } from '@nestjs/testing';
// import { PathFinderService } from './path-finder.service';

// // Mock logger for cleaner testing
// const createLoggerMock = () => ({
//     debug: jest.fn(),
//     log: jest.fn(),
//     warn: jest.fn(),
//     error: jest.fn(),
//     verbose: jest.fn(),
// });

// describe('PathFinderService', () => {
//     let service: PathFinderService;
//     let loggerMock: ReturnType<typeof createLoggerMock>;

//     // Constants
//     const GRID_SIZE = 5;

//     // Create mock terrain with different tile types
//     const createMockTerrain = (): TerrainTile[][] => {
//         const terrain: TerrainTile[][] = [];

//         // Create a 5x5 grid with grass
//         for (let row = 0; row < GRID_SIZE; row++) {
//             terrain[row] = [];
//             for (let col = 0; col < GRID_SIZE; col++) {
//                 terrain[row][col] = {
//                     position: { row, col },
//                     type: TileType.Grass,
//                 };
//             }
//         }

//         // Add some special tiles
//         // Wall in the middle
//         terrain[2][2].type = TileType.Wall;

//         // Water on the right side
//         terrain[1][3].type = TileType.Water;
//         terrain[2][3].type = TileType.Water;

//         // Ice on the bottom
//         terrain[3][1].type = TileType.Ice;

//         // Door on the left
//         terrain[2][1].type = TileType.Door;

//         return terrain;
//     };

//     // Create mock world objects
//     const createMockObjects = (): WorldObject[] => {
//         return [
//             // Trap at [0,2]
//             {
//                 position: { row: 0, col: 2 },
//                 type: ItemType.Trap,
//             },
//             // Gate on the door at [2,1]
//             {
//                 position: { row: 2, col: 1 },
//                 type: ItemType.Gate,
//             },
//         ];
//     };

//     beforeEach(async () => {
//         loggerMock = createLoggerMock();

//         const module: TestingModule = await Test.createTestingModule({
//             providers: [PathFinderService],
//         }).compile();

//         service = module.get<PathFinderService>(PathFinderService);

//         // Mock the logger
//         jest.spyOn(Logger.prototype, 'log').mockImplementation(loggerMock.log);
//         jest.spyOn(Logger.prototype, 'error').mockImplementation(loggerMock.error);
//         jest.spyOn(Logger.prototype, 'warn').mockImplementation(loggerMock.warn);
//         jest.spyOn(Logger.prototype, 'debug').mockImplementation(loggerMock.debug);
//     });

//     afterEach(() => {
//         jest.clearAllMocks();
//     });

//     it('should be defined', () => {
//         expect(service).toBeDefined();
//     });

//     describe('findShortestPath', () => {
//         it('should return a single position array when start and destination are the same', () => {
//             const terrain = createMockTerrain();
//             const objects = createMockObjects();
//             const start: GridCoordinate = { row: 0, col: 0 };

//             const result = service.findShortestPath(terrain, objects, start, start);

//             expect(result).toHaveLength(1);
//             expect(result[0]).toEqual(start);
//         });

//         it('should find a path around obstacles', () => {
//             const terrain = createMockTerrain();
//             const objects = createMockObjects();
//             const start: GridCoordinate = { row: 0, col: 0 };
//             const destination: GridCoordinate = { row: 4, col: 4 };

//             const result = service.findShortestPath(terrain, objects, start, destination);

//             // The path should exist and include start and destination
//             expect(result.length).toBeGreaterThan(1);
//             expect(result[0]).toEqual(start);
//             expect(result[result.length - 1]).toEqual(destination);

//             // The path should not go through walls
//             const wallPosition = { row: 2, col: 2 };
//             const hasWall = result.some((pos) => pos.row === wallPosition.row && pos.col === wallPosition.col);
//             expect(hasWall).toBeFalsy();

//             // The path should not go through traps
//             const trapPosition = { row: 0, col: 2 };
//             const hasTrap = result.some((pos) => pos.row === trapPosition.row && pos.col === trapPosition.col);
//             expect(hasTrap).toBeFalsy();

//             // The path should not go through doors with gates
//             const doorWithGatePosition = { row: 2, col: 1 };
//             const hasDoorWithGate = result.some((pos) => pos.row === doorWithGatePosition.row && pos.col === doorWithGatePosition.col);
//             expect(hasDoorWithGate).toBeFalsy();
//         });

//         it('should prefer lower cost paths', () => {
//             const terrain = createMockTerrain();
//             const objects = createMockObjects();

//             // Start next to ice tile
//             const start: GridCoordinate = { row: 3, col: 0 };
//             // Destination that can be reached through ice (faster) or grass
//             const destination: GridCoordinate = { row: 3, col: 2 };

//             const result = service.findShortestPath(terrain, objects, start, destination);

//             // Path should include the ice tile which has 0 movement cost
//             const icePosition = { row: 3, col: 1 };
//             const hasIce = result.some((pos) => pos.row === icePosition.row && pos.col === icePosition.col);
//             expect(hasIce).toBeTruthy();
//         });

//         it('should return an empty array when there is no path to destination', () => {
//             const terrain = createMockTerrain();
//             const objects = createMockObjects();

//             // Create a box of walls around the destination
//             const destination: GridCoordinate = { row: 4, col: 4 };
//             terrain[3][3].type = TileType.Wall;
//             terrain[3][4].type = TileType.Wall;
//             terrain[4][3].type = TileType.Wall;

//             const start: GridCoordinate = { row: 0, col: 0 };

//             const result = service.findShortestPath(terrain, objects, start, destination);

//             expect(result).toEqual([]);
//         });
//     });

//     describe('calculateMovementCost', () => {
//         it('should return the correct cost for different tile types', () => {
//             const terrain = createMockTerrain();

//             // Grass tile (cost 1)
//             const grassPosition: GridCoordinate = { row: 0, col: 0 };
//             expect(service.calculateMovementCost(grassPosition, terrain)).toBe(1);

//             // Water tile (cost 2)
//             const waterPosition: GridCoordinate = { row: 1, col: 3 };
//             expect(service.calculateMovementCost(waterPosition, terrain)).toBe(2);

//             // Ice tile (cost 0)
//             const icePosition: GridCoordinate = { row: 3, col: 1 };
//             expect(service.calculateMovementCost(icePosition, terrain)).toBe(0);

//             // Door tile (cost 1)
//             const doorPosition: GridCoordinate = { row: 2, col: 1 };
//             expect(service.calculateMovementCost(doorPosition, terrain)).toBe(1);

//             // Wall tile (cost -1, impassable)
//             const wallPosition: GridCoordinate = { row: 2, col: 2 };
//             expect(service.calculateMovementCost(wallPosition, terrain)).toBe(-1);
//         });
//     });

//     // Test private methods through their public interfaces
//     describe('private methods through public interfaces', () => {
//         it('should not include objects in the path when they are blocking', () => {
//             const terrain = createMockTerrain();
//             const objects = createMockObjects();
//             const start: GridCoordinate = { row: 0, col: 0 };

//             // Try to find a path to the trap location
//             const destination: GridCoordinate = { row: 0, col: 3 };

//             // First validate that without objects, a direct path exists
//             const objectsEmpty: WorldObject[] = [];
//             const resultWithoutObjects = service.findShortestPath(terrain, objectsEmpty, start, destination);
//             expect(resultWithoutObjects.length).toBeGreaterThan(1);

//             // Then check that with the trap object, the path still exists but goes around the trap
//             const resultWithObjects = service.findShortestPath(terrain, objects, start, destination);
//             expect(resultWithObjects.length).toBeGreaterThan(1);

//             // The path should reach the destination
//             const hasDestination =
//                 resultWithObjects[resultWithObjects.length - 1].row === destination.row &&
//                 resultWithObjects[resultWithObjects.length - 1].col === destination.col;
//             expect(hasDestination).toBeTruthy();

//             // The path should not include the trap position
//             const trapPosition = objects[0].position;
//             const hasTrap = resultWithObjects.some((pos) => pos.row === trapPosition.row && pos.col === trapPosition.col);
//             expect(hasTrap).toBeFalsy();
//         });

//         it('should not include positions outside the grid', () => {
//             const terrain = createMockTerrain();
//             const objects: WorldObject[] = [];

//             // Create a start position at the edge
//             const start: GridCoordinate = { row: 0, col: 0 };
//             // Create a destination where the path would naturally want to go outside the grid
//             const destination: GridCoordinate = { row: 0, col: 4 };

//             // Block the direct path inside the grid
//             terrain[0][1].type = TileType.Wall;
//             terrain[0][2].type = TileType.Wall;
//             terrain[0][3].type = TileType.Wall;

//             // The path should go down and around, not outside the grid
//             const result = service.findShortestPath(terrain, objects, start, destination);

//             // Check that all positions in the path are inside the grid
//             const allInGrid = result.every((pos) => pos.row >= 0 && pos.row < terrain.length && pos.col >= 0 && pos.col < terrain[0].length);
//             expect(allInGrid).toBeTruthy();
//         });
//     });
// });
