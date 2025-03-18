// import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
// import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
// import { TerrainTile, WorldObject } from '@app/modules/live-session/models/world-map.model';
// import { ItemType } from '@common/enums/item.enum';
// import { TileType } from '@common/enums/tile.enum';
// import { Logger } from '@nestjs/common';
// import { Test, TestingModule } from '@nestjs/testing';
// import { MovementCalculationService } from './movement-calculation.service';
// import { PathFinderService } from './path-finder.service';

// // les service  sont maintenant dans deux fichiers differents !!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!!

// // Mock logger for cleaner testing
// const createLoggerMock = () => ({
//     debug: jest.fn(),
//     log: jest.fn(),
//     warn: jest.fn(),
//     error: jest.fn(),
//     verbose: jest.fn(),
// });

// describe('MovementCalculationService', () => {
//     let service: MovementCalculationService;
//     let pathFinder: jest.Mocked<PathFinderService>;
//     let loggerMock: Record<string, jest.Mock>;

//     // Test constants
//     const MAX_MOVEMENT_POINTS = 5;
//     const TEST_TERRAIN: TerrainTile[][] = [
//         [
//             { type: TileType.Grass, position: { row: 0, col: 0 } },
//             { type: TileType.Ice, position: { row: 0, col: 1 } },
//             { type: TileType.Wall, position: { row: 0, col: 2 } },
//         ],
//         [
//             { type: TileType.Water, position: { row: 1, col: 0 } },
//             { type: TileType.Door, position: { row: 1, col: 1 } },
//             { type: TileType.Grass, position: { row: 1, col: 2 } },
//         ],
//         [
//             { type: TileType.Wall, position: { row: 2, col: 0 } },
//             { type: TileType.Grass, position: { row: 2, col: 1 } },
//             { type: TileType.Ice, position: { row: 2, col: 2 } },
//         ],
//     ];

//     const TEST_OBJECTS: WorldObject[] = [
//         { type: ItemType.Gate, position: { row: 1, col: 1 } },
//         { type: ItemType.Trap, position: { row: 0, col: 1 } },
//     ];

//     const TEST_PLAYERS: SessionParticipant[] = [
//         {
//             id: 'player1',
//             name: 'Player 1',
//             position: { row: 0, col: 0 },
//             spawnPoint: { row: 0, col: 0 },
//             hasAbandoned: false,
//         } as SessionParticipant,
//         {
//             id: 'player2',
//             name: 'Player 2',
//             position: { row: 1, col: 1 },
//             spawnPoint: { row: 1, col: 1 },
//             hasAbandoned: false,
//         } as SessionParticipant,
//     ];

//     beforeEach(async () => {
//         const pathFinderMock = {
//             findShortestPath: jest.fn(),
//             calculateMovementCost: jest.fn(),
//         };

//         loggerMock = createLoggerMock();

//         const module: TestingModule = await Test.createTestingModule({
//             providers: [
//                 MovementCalculationService,
//                 { provide: PathFinderService, useValue: pathFinderMock },
//                 { provide: Logger, useValue: loggerMock },
//             ],
//         }).compile();

//         service = module.get<MovementCalculationService>(MovementCalculationService);
//         pathFinder = module.get(PathFinderService);

//         // Reset mock calls
//         jest.clearAllMocks();
//     });

//     it('should be defined', () => {
//         expect(service).toBeDefined();
//     });

//     describe('calculatePossibleMoves', () => {
//         it('should return empty array when movement points are 0', () => {
//             const currentPosition = { row: 0, col: 0 };
//             const result = service.calculatePossibleMoves(TEST_TERRAIN, [], currentPosition, 0);

//             expect(result).toEqual([]);
//             expect(loggerMock.debug).not.toHaveBeenCalled();
//         });

//         it('should calculate reachable positions with movement points', () => {
//             const currentPosition = { row: 0, col: 0 };
//             const result = service.calculatePossibleMoves(TEST_TERRAIN, [], currentPosition, 2);

//             expect(result.length).toBeGreaterThan(0);
//             // Current position is not included in the reachable positions based on the implementation
//             expect(result).toContainEqual({ row: 0, col: 1 }); // Adjacent tile
//         });

//         it('should handle blocking objects', () => {
//             const currentPosition = { row: 0, col: 0 };
//             const result = service.calculatePossibleMoves(TEST_TERRAIN, TEST_OBJECTS, currentPosition, 2);

//             expect(result).not.toContainEqual({ row: 0, col: 1 }); // Trap position
//             expect(result).not.toContainEqual({ row: 1, col: 1 }); // Gate position
//         });

//         it('should handle ice tiles as special movement cost', () => {
//             const currentPosition = { row: 0, col: 1 }; // Starting on ice
//             const customTerrain = [
//                 [
//                     { type: TileType.Ice, position: { row: 0, col: 0 } },
//                     { type: TileType.Ice, position: { row: 0, col: 1 } },
//                     { type: TileType.Ice, position: { row: 0, col: 2 } },
//                 ],
//                 [
//                     { type: TileType.Grass, position: { row: 1, col: 0 } },
//                     { type: TileType.Grass, position: { row: 1, col: 1 } },
//                     { type: TileType.Grass, position: { row: 1, col: 2 } },
//                 ],
//             ];

//             const result = service.calculatePossibleMoves(customTerrain, [], currentPosition, 2);

//             // Should reach farther due to ice tiles having 0 cost
//             expect(result).toContainEqual({ row: 0, col: 0 });
//             expect(result).toContainEqual({ row: 0, col: 2 });
//         });

//         it('should handle water tiles as higher movement cost', () => {
//             const currentPosition = { row: 0, col: 0 };
//             const customTerrain = [
//                 [
//                     { type: TileType.Grass, position: { row: 0, col: 0 } },
//                     { type: TileType.Grass, position: { row: 0, col: 1 } },
//                     { type: TileType.Grass, position: { row: 0, col: 2 } },
//                 ],
//                 [
//                     { type: TileType.Water, position: { row: 1, col: 0 } },
//                     { type: TileType.Water, position: { row: 1, col: 1 } },
//                     { type: TileType.Water, position: { row: 1, col: 2 } },
//                 ],
//             ];

//             // With only 1 movement point, water tiles shouldn't be reachable
//             const result = service.calculatePossibleMoves(customTerrain, [], currentPosition, 1);

//             expect(result).toContainEqual({ row: 0, col: 1 });
//             expect(result).not.toContainEqual({ row: 1, col: 0 }); // Water tile costs 2
//         });

//         it('should handle wall tiles as impassable', () => {
//             const currentPosition = { row: 0, col: 0 };
//             const result = service.calculatePossibleMoves(TEST_TERRAIN, [], currentPosition, MAX_MOVEMENT_POINTS);

//             expect(result).not.toContainEqual({ row: 0, col: 2 }); // Wall tile
//             expect(result).not.toContainEqual({ row: 2, col: 0 }); // Wall tile
//         });

//         it('should handle out of bounds positions', () => {
//             const currentPosition = { row: 2, col: 2 };
//             const result = service.calculatePossibleMoves(TEST_TERRAIN, [], currentPosition, MAX_MOVEMENT_POINTS);

//             expect(result).not.toContainEqual({ row: -1, col: 0 });
//             expect(result).not.toContainEqual({ row: 3, col: 0 });
//             expect(result).not.toContainEqual({ row: 0, col: -1 });
//             expect(result).not.toContainEqual({ row: 0, col: 3 });
//         });
//     });

//     describe('findShortestPath', () => {
//         it('should delegate to pathFinder service', () => {
//             const start: GridCoordinate = { row: 0, col: 0 };
//             const destination: GridCoordinate = { row: 1, col: 1 };
//             const expectedPath = [start, destination];

//             pathFinder.findShortestPath.mockReturnValue(expectedPath);

//             const result = service.findShortestPath(TEST_TERRAIN, TEST_OBJECTS, start, destination);

//             expect(result).toBe(expectedPath);
//             expect(pathFinder.findShortestPath).toHaveBeenCalledWith(TEST_TERRAIN, TEST_OBJECTS, start, destination);
//         });

//         it('should handle path with obstacles', () => {
//             const start: GridCoordinate = { row: 0, col: 0 };
//             const destination: GridCoordinate = { row: 2, col: 2 };
//             const objects = [
//                 { type: ItemType.Trap, position: { row: 1, col: 1 } },
//                 { type: ItemType.Gate, position: { row: 0, col: 1 } },
//             ];
//             const expectedPath = [start, { row: 1, col: 0 }, { row: 2, col: 1 }, destination];

//             pathFinder.findShortestPath.mockReturnValue(expectedPath);

//             const result = service.findShortestPath(TEST_TERRAIN, objects, start, destination);
//             expect(result).toEqual(expectedPath);
//         });

//         it('should handle unreachable destination', () => {
//             const start: GridCoordinate = { row: 0, col: 0 };
//             const destination: GridCoordinate = { row: 1, col: 1 };

//             pathFinder.findShortestPath.mockReturnValue(null);

//             const result = service.findShortestPath(TEST_TERRAIN, TEST_OBJECTS, start, destination);
//             expect(result).toBeNull();
//         });
//     });

//     describe('calculateMovementCost', () => {
//         it('should delegate to pathFinder service', () => {
//             const position: GridCoordinate = { row: 0, col: 0 };
//             const expectedCost = 2;

//             pathFinder.calculateMovementCost.mockReturnValue(expectedCost);

//             const result = service.calculateMovementCost(position, TEST_TERRAIN);

//             expect(result).toBe(expectedCost);
//             expect(pathFinder.calculateMovementCost).toHaveBeenCalledWith(position, TEST_TERRAIN);
//         });

//         it('should handle different terrain types for movement cost', () => {
//             const position: GridCoordinate = { row: 0, col: 1 }; // Ice tile position
//             const expectedCost = 1;

//             pathFinder.calculateMovementCost.mockReturnValue(expectedCost);

//             const result = service.calculateMovementCost(position, TEST_TERRAIN);
//             expect(result).toBe(expectedCost);
//         });

//         it('should handle wall tiles', () => {
//             const position: GridCoordinate = { row: 0, col: 2 }; // Wall tile position
//             const expectedCost = Infinity;

//             pathFinder.calculateMovementCost.mockReturnValue(expectedCost);

//             const result = service.calculateMovementCost(position, TEST_TERRAIN);
//             expect(result).toBe(expectedCost);
//         });
//     });

//     describe('findValidRespawnPosition', () => {
//         it('should return original spawn point if not occupied', () => {
//             const spawnPoint = { row: 2, col: 2 };
//             const result = service.findValidRespawnPosition(spawnPoint, TEST_PLAYERS);

//             expect(result).toEqual(spawnPoint);
//             expect(loggerMock.debug).toHaveBeenCalledWith('Using original spawn point for respawn');
//         });

//         it('should find adjacent position if spawn point is occupied', () => {
//             const spawnPoint = { row: 0, col: 0 }; // Occupied by player1
//             const result = service.findValidRespawnPosition(spawnPoint, TEST_PLAYERS);

//             expect(result).not.toEqual(spawnPoint);
//             expect(loggerMock.debug).toHaveBeenCalledWith('Original spawn point is occupied, finding adjacent position');
//             expect(loggerMock.debug).toHaveBeenCalledWith('Found valid respawn position');
//         });

//         it('should use fallback position if all adjacent positions are occupied', () => {
//             // Create many players occupying all possible positions
//             const manyPlayers = [
//                 ...TEST_PLAYERS,
//                 { position: { row: 0, col: 1 } } as SessionParticipant,
//                 { position: { row: 1, col: 0 } } as SessionParticipant,
//                 { position: { row: 1, col: 1 } } as SessionParticipant,
//                 { position: { row: 0, col: -1 } } as SessionParticipant,
//                 { position: { row: -1, col: 0 } } as SessionParticipant,
//                 { position: { row: -1, col: -1 } } as SessionParticipant,
//                 { position: { row: -1, col: 1 } } as SessionParticipant,
//                 { position: { row: 1, col: -1 } } as SessionParticipant,
//             ];

//             // Reset the mock to ensure we can verify the calls
//             jest.clearAllMocks();

//             const spawnPoint = { row: 0, col: 0 }; // Occupied by player1
//             const result = service.findValidRespawnPosition(spawnPoint, manyPlayers);

//             expect(result).not.toEqual(spawnPoint);
//             expect(loggerMock.warn).toHaveBeenCalledWith('No valid respawn position found, using fallback');
//         });
//     });

//     describe('isPositionOccupied', () => {
//         it('should return true if position is occupied by a player', () => {
//             const position = { row: 0, col: 0 }; // Position of player1
//             const result = service.isPositionOccupied(position, TEST_PLAYERS);

//             expect(result).toBe(true);
//         });

//         it('should return false if position is not occupied', () => {
//             const position = { row: 2, col: 2 }; // Unoccupied position
//             const result = service.isPositionOccupied(position, TEST_PLAYERS);

//             expect(result).toBe(false);
//         });
//     });

//     describe('isPositionBlocked', () => {
//         it('should return true for a wall tile', () => {
//             const position = { row: 0, col: 2 }; // Wall tile position
//             const tile = TEST_TERRAIN[0][2];

//             const result = service.isPositionBlocked(position, tile, {
//                 terrain: TEST_TERRAIN,
//                 objects: [],
//                 objectMap: new Map(),
//                 movementPoints: MAX_MOVEMENT_POINTS,
//                 visitedPositions: new Set(),
//                 costToReach: new Map(),
//                 reachablePositions: [],
//             });

//             expect(result).toBe(true);
//         });

//         it('should return true for a position with a blocking object', () => {
//             const position = { row: 0, col: 1 }; // Position with trap
//             const tile = TEST_TERRAIN[0][1];
//             const objectMap = new Map();
//             objectMap.set('0,1', TEST_OBJECTS[1]); // Trap object

//             const result = service.isPositionBlocked(position, tile, {
//                 terrain: TEST_TERRAIN,
//                 objects: TEST_OBJECTS,
//                 objectMap,
//                 movementPoints: MAX_MOVEMENT_POINTS,
//                 visitedPositions: new Set(),
//                 costToReach: new Map(),
//                 reachablePositions: [],
//             });

//             expect(result).toBe(true);
//         });

//         it('should return false for a valid non-blocked position', () => {
//             const position = { row: 1, col: 2 }; // Empty grass tile
//             const tile = TEST_TERRAIN[1][2];

//             const result = service.isPositionBlocked(position, tile, {
//                 terrain: TEST_TERRAIN,
//                 objects: TEST_OBJECTS,
//                 objectMap: new Map(),
//                 movementPoints: MAX_MOVEMENT_POINTS,
//                 visitedPositions: new Set(),
//                 costToReach: new Map(),
//                 reachablePositions: [],
//             });

//             expect(result).toBe(false);
//         });
//     });

//     describe('isOutOfBounds', () => {
//         it('should return true for negative coordinates', () => {
//             const position = { row: -1, col: 0 };
//             const result = service.isOutOfBounds(position, TEST_TERRAIN);

//             expect(result).toBe(true);
//         });

//         it('should return true for coordinates beyond terrain size', () => {
//             const position = { row: 0, col: 3 }; // Out of bounds (col)
//             const result = service.isOutOfBounds(position, TEST_TERRAIN);

//             expect(result).toBe(true);

//             const position2 = { row: 3, col: 0 }; // Out of bounds (row)
//             const result2 = service.isOutOfBounds(position2, TEST_TERRAIN);

//             expect(result2).toBe(true);
//         });

//         it('should return false for valid coordinates', () => {
//             const position = { row: 1, col: 1 };
//             const result = service.isOutOfBounds(position, TEST_TERRAIN);

//             expect(result).toBe(false);
//         });
//     });
// });
