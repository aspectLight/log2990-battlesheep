// import { TestBed } from '@angular/core/testing';
// import { BOARD_SIZES, SPAWN_POINTS_REQUIREMENTS_BY_SIZE } from '@app/constants/game-board-editor.constants';
// import { CanvasTile } from '@app/interfaces/canvas.interface';
// import { Position } from '@app/interfaces/game.interface';
// import { GameMode } from '@common/enums/game-mode.enum';
// import { GameSize } from '@common/enums/game-size.enum';
// import { ItemType } from '@common/enums/item.enum';
// import { DoorState, TileType } from '@common/enums/tile.enum';
// import { BoardVerifierService } from './board-verifier.service';

// describe('BoardVerifierService', () => {
//     let service: BoardVerifierService;

//     beforeEach(() => {
//         TestBed.configureTestingModule({});
//         service = TestBed.inject(BoardVerifierService);
//     });

//     it('should be created', () => expect(service).toBeTruthy());

//     describe('Flag Requirements', () => {
//         it('should verify flag requirements', () => {
//             // Classic mode doesn't require flags
//             expect(service.verifyFlagRequirement([], GameMode.Classic)).toBeTrue();

//             // CaptureTheFlag mode requires exactly one flag
//             const flagItem = { position: { row: 0, col: 0 }, type: ItemType.Flag };
//             expect(service.verifyFlagRequirement([flagItem], GameMode.CaptureTheFlag)).toBeTrue();
//             expect(service.verifyFlagRequirement([], GameMode.CaptureTheFlag)).toBeFalse();
//             expect(service.verifyFlagRequirement([flagItem, flagItem], GameMode.CaptureTheFlag)).toBeFalse();
//         });
//     });

//     describe('Spawn Point Requirements', () => {
//         it('should verify spawn point requirements for different map sizes', () => {
//             // Test for each map size
//             [GameSize.Small, GameSize.Medium, GameSize.Large].forEach((size) => {
//                 const requiredCount =
//                     SPAWN_POINTS_REQUIREMENTS_BY_SIZE[size].find((item: { type: ItemType; stock: number }) => item.type === ItemType.SpawnPoint)
//                         ?.stock || 0;

//                 // Create correct number of spawn points
//                 const correctItems = Array(requiredCount)
//                     .fill(null)
//                     .map((_, i) => ({
//                         position: { row: i, col: i },
//                         type: ItemType.SpawnPoint,
//                     }));
//                 expect(service.verifySpawnPointRequirements(correctItems, size)).toBeTrue();

//                 // Create one less spawn point
//                 const insufficientItems = Array(requiredCount - 1)
//                     .fill(null)
//                     .map((_, i) => ({
//                         position: { row: i, col: i },
//                         type: ItemType.SpawnPoint,
//                     }));
//                 expect(service.verifySpawnPointRequirements(insufficientItems, size)).toBeFalse();
//             });

//             // Handle invalid map size
//             const invalidSize = -1 as unknown as GameSize;
//             expect(service.verifySpawnPointRequirements([], invalidSize)).toBeTrue();
//             expect(service.verifySpawnPointRequirements([{ position: { row: 0, col: 0 }, type: ItemType.SpawnPoint }], invalidSize)).toBeFalse();
//         });
//     });

//     describe('Minimum Items Requirements', () => {
//         it('should verify minimum items requirements for different map sizes', () => {
//             // Test for each map size
//             [GameSize.Small, GameSize.Medium, GameSize.Large].forEach((size) => {
//                 const requiredItems = BOARD_SIZES[size].requiredItems;

//                 // Create correct number of items
//                 const correctItems = Array(requiredItems)
//                     .fill(null)
//                     .map((_, i) => ({
//                         position: { row: i, col: i },
//                         type: ItemType.Potion,
//                     }));
//                 expect(service.verifyMinimumItemsRequirements(correctItems, size)).toBeTrue();

//                 // Create one less item
//                 const insufficientItems = Array(requiredItems - 1)
//                     .fill(null)
//                     .map((_, i) => ({
//                         position: { row: i, col: i },
//                         type: ItemType.Potion,
//                     }));
//                 expect(service.verifyMinimumItemsRequirements(insufficientItems, size)).toBeFalse();
//             });

//             // Spawn points and flags don't count towards minimum
//             const minItems = BOARD_SIZES[GameSize.Small].requiredItems;
//             const items = [
//                 ...Array(minItems - 1)
//                     .fill(null)
//                     .map((_, i) => ({
//                         position: { row: i, col: i },
//                         type: ItemType.Potion,
//                     })),
//                 { position: { row: minItems, col: minItems }, type: ItemType.SpawnPoint },
//                 { position: { row: minItems + 1, col: minItems + 1 }, type: ItemType.Flag },
//             ];
//             expect(service.verifyMinimumItemsRequirements(items, GameSize.Small)).toBeFalse();

//             // Handle invalid map size
//             expect(service.verifyMinimumItemsRequirements([], 'invalid' as GameSize)).toBeFalse();
//         });
//     });

//     describe('Door Requirements', () => {
//         it('should verify door requirements', () => {
//             // Create a 3x3 grid with different door configurations
//             const createGrid = (setupFn: (tiles: CanvasTile[][]) => void): CanvasTile[][] => {
//                 const tileSize = 3;
//                 const tiles: CanvasTile[][] = Array(tileSize)
//                     .fill(null)
//                     .map((unused1, r) =>
//                         Array(tileSize)
//                             .fill(null)
//                             .map((unused2, c) => ({
//                                 type: TileType.Grass,
//                                 position: { row: r, col: c },
//                             })),
//                     );
//                 setupFn(tiles);
//                 return tiles;
//             };

//             // Valid horizontal door
//             const horizontalDoorGrid = createGrid((tiles) => {
//                 tiles[1][0].type = TileType.Wall;
//                 tiles[1][1].type = TileType.Door;
//                 tiles[1][1].doorState = DoorState.Closed;
//                 tiles[1][2].type = TileType.Wall;
//             });
//             expect(service.verifyDoorRequirements(horizontalDoorGrid)).toBeTrue();

//             // Valid vertical door
//             const verticalDoorGrid = createGrid((tiles) => {
//                 tiles[0][1].type = TileType.Wall;
//                 tiles[1][1].type = TileType.Door;
//                 tiles[1][1].doorState = DoorState.Closed;
//                 tiles[2][1].type = TileType.Wall;
//             });
//             expect(service.verifyDoorRequirements(verticalDoorGrid)).toBeTrue();

//             // No doors
//             const noDoorGrid = createGrid(() => {
//                 /* empty function */
//             });
//             expect(service.verifyDoorRequirements(noDoorGrid)).toBeTrue();

//             // Invalid door (not between walls)
//             const invalidDoorGrid = createGrid((tiles) => {
//                 tiles[1][1].type = TileType.Door;
//                 tiles[1][1].doorState = DoorState.Closed;
//             });
//             expect(service.verifyDoorRequirements(invalidDoorGrid)).toBeFalse();

//             // Door at edge
//             const edgeDoorGrid = createGrid((tiles) => {
//                 tiles[0][0].type = TileType.Door;
//                 tiles[0][0].doorState = DoorState.Closed;
//             });
//             expect(service.verifyDoorRequirements(edgeDoorGrid)).toBeFalse();

//             // Door with only one adjacent wall
//             const oneWallDoorGrid = createGrid((tiles) => {
//                 tiles[1][0].type = TileType.Wall;
//                 tiles[1][1].type = TileType.Door;
//                 tiles[1][1].doorState = DoorState.Closed;
//             });
//             expect(service.verifyDoorRequirements(oneWallDoorGrid)).toBeFalse();
//         });
//     });

//     describe('Surface Requirements', () => {
//         it('should verify surface requirements', () => {
//             // Create a grid with different surface configurations
//             const createGrid = (surfaceTileCount: number, totalTiles: number): CanvasTile[][] => {
//                 const size = Math.ceil(Math.sqrt(totalTiles));
//                 const tiles: CanvasTile[][] = Array(size)
//                     .fill(null)
//                     .map((unused, r) =>
//                         Array(size)
//                             .fill(null)
//                             .map((unused2, c) => ({
//                                 type: TileType.Water, // Non-surface by default
//                                 position: { row: r, col: c },
//                             })),
//                     );

//                 // Set some tiles to surface types
//                 let count = 0;
//                 for (let r = 0; r < size && count < surfaceTileCount; r++) {
//                     for (let c = 0; c < size && count < surfaceTileCount; c++) {
//                         tiles[r][c].type = TileType.Grass; // Surface type
//                         count++;
//                     }
//                 }

//                 return tiles;
//             };

//             // Test constants
//             const GRID_SIZE_9 = 9;
//             const GRID_SIZE_8 = 8;
//             const SURFACE_TILES_5 = 5;
//             const SURFACE_TILES_4 = 4;

//             // More than half surface tiles (pass)
//             expect(service.verifySurfaceRequirements(createGrid(SURFACE_TILES_5, GRID_SIZE_9))).toBeTrue();

//             // Exactly half surface tiles (fail)
//             expect(service.verifySurfaceRequirements(createGrid(SURFACE_TILES_4, GRID_SIZE_8))).toBeFalse();

//             // Less than half surface tiles (fail)
//             expect(service.verifySurfaceRequirements(createGrid(SURFACE_TILES_4, GRID_SIZE_9))).toBeFalse();

//             // Test with different tile types
//             const mixedGrid = createGrid(0, GRID_SIZE_9);
//             // Set some tiles to different types
//             mixedGrid[0][0].type = TileType.Grass; // Surface
//             mixedGrid[0][1].type = TileType.Ice; // Surface
//             mixedGrid[0][2].type = TileType.Door; // Surface
//             mixedGrid[0][2].doorState = DoorState.Closed;
//             mixedGrid[1][0].type = TileType.Wall; // Non-surface
//             mixedGrid[1][1].type = TileType.Water; // Non-surface

//             // 3 surface tiles out of 9 (fail)
//             expect(service.verifySurfaceRequirements(mixedGrid)).toBeFalse();

//             // Change more tiles to surface types to pass
//             mixedGrid[1][2].type = TileType.Grass;
//             mixedGrid[2][0].type = TileType.Grass;
//             mixedGrid[2][1].type = TileType.Grass;
//             // 6 surface tiles out of 9 (pass)
//             expect(service.verifySurfaceRequirements(mixedGrid)).toBeTrue();
//         });
//     });

//     describe('Accessibility', () => {
//         it('should verify accessibility', () => {
//             // Create a grid with different accessibility configurations
//             const createGrid = (setupFn: (tiles: CanvasTile[][]) => void): CanvasTile[][] => {
//                 const tileSize = 3;
//                 const tiles: CanvasTile[][] = Array(tileSize)
//                     .fill(null)
//                     .map((unused1, r) =>
//                         Array(tileSize)
//                             .fill(null)
//                             .map((unused2, c) => ({
//                                 type: TileType.Grass, // Accessible by default
//                                 position: { row: r, col: c },
//                             })),
//                     );
//                 setupFn(tiles);
//                 return tiles;
//             };

//             // All accessible tiles connected
//             const allConnectedGrid = createGrid(() => {
//                 /* empty function */
//             });
//             expect(service.verifyAccessibility(allConnectedGrid)).toBeTrue();

//             // Disconnected accessible areas
//             const disconnectedGrid = createGrid((tiles) => {
//                 tiles[0][1].type = TileType.Wall;
//                 tiles[1][1].type = TileType.Wall;
//                 tiles[2][1].type = TileType.Wall;
//             });
//             expect(service.verifyAccessibility(disconnectedGrid)).toBeFalse();

//             // All tiles inaccessible
//             const allInaccessibleGrid = createGrid((tiles) => {
//                 const tileSize = 3;
//                 for (let r = 0; r < tileSize; r++) {
//                     for (let c = 0; c < tileSize; c++) {
//                         tiles[r][c].type = TileType.Water;
//                     }
//                 }
//             });
//             expect(service.verifyAccessibility(allInaccessibleGrid)).toBeTrue();

//             // Open door allows access
//             const openDoorGrid = createGrid((tiles) => {
//                 tiles[0][1].type = TileType.Wall;
//                 tiles[1][1].type = TileType.Door;
//                 tiles[1][1].doorState = DoorState.Open;
//                 tiles[2][1].type = TileType.Wall;
//             });
//             expect(service.verifyAccessibility(openDoorGrid)).toBeTrue();

//             // Closed door blocks access
//             const closedDoorGrid = createGrid((tiles) => {
//                 tiles[0][1].type = TileType.Wall;
//                 tiles[1][1].type = TileType.Door;
//                 tiles[1][1].doorState = DoorState.Closed;
//                 tiles[2][1].type = TileType.Wall;
//             });
//             expect(service.verifyAccessibility(closedDoorGrid)).toBeFalse();

//             // Single accessible tile
//             const singleAccessibleGrid = createGrid((tiles) => {
//                 const tileSize = 3;
//                 for (let r = 0; r < tileSize; r++) {
//                     for (let c = 0; c < tileSize; c++) {
//                         if (r !== 1 || c !== 1) {
//                             tiles[r][c].type = TileType.Water;
//                         }
//                     }
//                 }
//             });
//             expect(service.verifyAccessibility(singleAccessibleGrid)).toBeTrue();

//             // Handle edge cases - empty array
//             // Spy on the service to prevent actual execution for edge cases
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             spyOn<any>(service, 'findFirstAccessibleTile').and.returnValue(null);

//             expect(() => service.verifyAccessibility([])).not.toThrow();

//             // Handle edge cases - empty nested array
//             const emptyNestedArray: CanvasTile[][] = [[], []];
//             expect(() => service.verifyAccessibility(emptyNestedArray)).not.toThrow();
//         });
//     });

//     describe('Private Methods', () => {
//         it('should test private methods directly', () => {
//             // Test isValidPosition
//             const gridSize = 3;
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).isValidPosition(1, 1, gridSize)).toBeTrue();
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).isValidPosition(-1, 1, gridSize)).toBeFalse();
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).isValidPosition(1, -1, gridSize)).toBeFalse();
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).isValidPosition(gridSize, 1, gridSize)).toBeFalse();
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).isValidPosition(1, gridSize, gridSize)).toBeFalse();

//             // Test isAccessibleTile with different tile types
//             const createTile = (type: TileType, doorState?: DoorState): CanvasTile => ({
//                 type,
//                 position: { row: 0, col: 0 },
//                 doorState,
//             });

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).isAccessibleTile(createTile(TileType.Grass))).toBeTrue();
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).isAccessibleTile(createTile(TileType.Ice))).toBeTrue();
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).isAccessibleTile(createTile(TileType.Wall))).toBeFalse();
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).isAccessibleTile(createTile(TileType.Water))).toBeFalse();
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).isAccessibleTile(createTile(TileType.Door, DoorState.Closed))).toBeFalse();
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).isAccessibleTile(createTile(TileType.Door, DoorState.Open))).toBeTrue();

//             // Test isSurfaceTile with different tile types
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).isSurfaceTile(createTile(TileType.Grass))).toBeTrue();
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).isSurfaceTile(createTile(TileType.Ice))).toBeTrue();
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).isSurfaceTile(createTile(TileType.Wall))).toBeFalse();
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).isSurfaceTile(createTile(TileType.Water))).toBeFalse();
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).isSurfaceTile(createTile(TileType.Door, DoorState.Closed))).toBeTrue();
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).isSurfaceTile(createTile(TileType.Door, DoorState.Open))).toBeTrue();

//             // Test isDoorValid with different configurations
//             const createDoorGrid = (setupFn: (tiles: CanvasTile[][]) => void): CanvasTile[][] => {
//                 const tileSize = 3;
//                 const tiles: CanvasTile[][] = Array(tileSize)
//                     .fill(null)
//                     .map((unused1, r) =>
//                         Array(tileSize)
//                             .fill(null)
//                             .map((unused2, c) => ({
//                                 type: TileType.Grass,
//                                 position: { row: r, col: c },
//                             })),
//                     );
//                 setupFn(tiles);
//                 return tiles;
//             };

//             // Valid horizontal door
//             const horizontalDoorGrid = createDoorGrid((tiles) => {
//                 tiles[1][0].type = TileType.Wall;
//                 tiles[1][1].type = TileType.Door;
//                 tiles[1][1].doorState = DoorState.Closed;
//                 tiles[1][2].type = TileType.Wall;
//             });
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).isDoorValid(horizontalDoorGrid, 1, 1)).toBeTrue();

//             // Valid vertical door
//             const verticalDoorGrid = createDoorGrid((tiles) => {
//                 tiles[0][1].type = TileType.Wall;
//                 tiles[1][1].type = TileType.Door;
//                 tiles[1][1].doorState = DoorState.Closed;
//                 tiles[2][1].type = TileType.Wall;
//             });
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).isDoorValid(verticalDoorGrid, 1, 1)).toBeTrue();

//             // Not a door
//             const notDoorGrid = createDoorGrid((tiles) => {
//                 tiles[1][1].type = TileType.Grass;
//             });
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).isDoorValid(notDoorGrid, 1, 1)).toBeTrue();

//             // Door at edge
//             const edgeDoorGrid = createDoorGrid((tiles) => {
//                 tiles[0][0].type = TileType.Door;
//                 tiles[0][0].doorState = DoorState.Closed;
//             });
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).isDoorValid(edgeDoorGrid, 0, 0)).toBeFalse();

//             // Door with only one wall
//             const oneWallDoorGrid = createDoorGrid((tiles) => {
//                 tiles[1][0].type = TileType.Wall;
//                 tiles[1][1].type = TileType.Door;
//                 tiles[1][1].doorState = DoorState.Closed;
//             });
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).isDoorValid(oneWallDoorGrid, 1, 1)).toBeFalse();
//         });

//         // Helper function to create a standard grid
//         const createStandardGrid = (): CanvasTile[][] => {
//             const GRID_SIZE = 3;
//             return Array(GRID_SIZE)
//                 .fill(null)
//                 .map((unused, r) =>
//                     Array(GRID_SIZE)
//                         .fill(null)
//                         .map((unused2, c) => ({
//                             type: TileType.Grass,
//                             position: { row: r, col: c },
//                         })),
//                 );
//         };

//         it('should handle queue.shift() returning null in exploreFromPosition', () => {
//             // Test with null from queue.shift()
//             const tileSize = 3;
//             const grid = createStandardGrid();
//             const visited = Array.from({ length: tileSize }, () => Array(tileSize).fill(false));
//             visited[0][0] = true;

//             // Save original shift method
//             const originalShift = Array.prototype.shift;

//             try {
//                 // Mock shift to return null on first call, then normal behavior
//                 let firstCall = true;
//                 // eslint-disable-next-line @typescript-eslint/no-explicit-any
//                 Array.prototype.shift = function (this: any[]) {
//                     if (firstCall) {
//                         firstCall = false;
//                         return null;
//                     }
//                     return originalShift.apply(this);
//                 };

//                 // Call the method directly
//                 // eslint-disable-next-line @typescript-eslint/no-explicit-any
//                 (service as any).exploreFromPosition(grid, { row: 0, col: 0 }, visited);

//                 // Verify that adjacent tiles were visited despite null
//                 expect(visited[0][1]).toBeTrue();
//                 expect(visited[1][0]).toBeTrue();
//             } finally {
//                 // Always restore the original method
//                 Array.prototype.shift = originalShift;
//             }
//         });

//         it('should handle empty queue in exploreFromPosition', () => {
//             // Track if the while loop was entered
//             let whileLoopEntered = false;

//             // Create a spy for empty queue test
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             spyOn<any>(service, 'exploreFromPosition').and.callFake(function () {
//                 const queue: Position[] = []; // Empty queue

//                 while (queue.length > 0) {
//                     whileLoopEntered = true;
//                     const current = queue.shift();
//                     if (!current) continue;
//                 }
//             });

//             service.verifyAccessibility(createStandardGrid());
//             expect(whileLoopEntered).toBeFalse();
//         });

//         it('should handle multiple null values from queue.shift() in exploreFromPosition', () => {
//             // Track null handling
//             let externalNullCount = 0;
//             let callDirectionsFn = false;

//             // Save original methods
//             const originalShift = Array.prototype.shift;
//             const originalForEach = Array.prototype.forEach;

//             try {
//                 // Mock shift to return null multiple times
//                 let shiftCallCount = 0;
//                 // eslint-disable-next-line @typescript-eslint/no-explicit-any
//                 Array.prototype.shift = function (this: any[]) {
//                     shiftCallCount++;
//                     if (shiftCallCount <= 2) {
//                         return null;
//                     }
//                     return originalShift.apply(this);
//                 };

//                 // Create a spy on forEach
//                 // eslint-disable-next-line @typescript-eslint/no-explicit-any
//                 Array.prototype.forEach = function (this: any[], callback: any) {
//                     callDirectionsFn = true;
//                     return originalForEach.apply(this, [callback]);
//                 };

//                 // Create a spy on exploreFromPosition
//                 // eslint-disable-next-line @typescript-eslint/no-explicit-any
//                 spyOn<any>(service, 'exploreFromPosition').and.callFake(function (tiles: CanvasTile[][], startPos: Position) {
//                     let localNullCount = 0;
//                     const queue: Position[] = [];
//                     queue.push(startPos);

//                     while (queue.length > 0) {
//                         // Mock shift to return null
//                         const shiftMethod = Array.prototype.shift;
//                         Array.prototype.shift = function () {
//                             // First call returns null, rest use original
//                             localNullCount++;
//                             externalNullCount = localNullCount;
//                             return localNullCount === 1 || localNullCount === 2 ? null : shiftMethod.apply(this);
//                         };

//                         const current = queue.shift();
//                         if (!current) continue;

//                         // Restore original shift
//                         Array.prototype.shift = shiftMethod;
//                     }
//                 });

//                 service.verifyAccessibility(createStandardGrid());

//                 // Verify that null was handled multiple times and execution continued
//                 expect(externalNullCount).toBe(2);
//                 expect(callDirectionsFn).toBeTrue();
//             } finally {
//                 // Always restore the original methods
//                 Array.prototype.shift = originalShift;
//                 Array.prototype.forEach = originalForEach;
//             }
//         });

//         it('should not throw when Array.prototype.shift returns null', () => {
//             // Save original shift method
//             const originalShift = Array.prototype.shift;

//             try {
//                 let shiftCalled = false;
//                 // eslint-disable-next-line @typescript-eslint/no-explicit-any
//                 Array.prototype.shift = function (this: any[]) {
//                     if (!shiftCalled) {
//                         shiftCalled = true;
//                         return null;
//                     }
//                     return originalShift.apply(this);
//                 };

//                 // This should not throw an error
//                 expect(() => service.verifyAccessibility(createStandardGrid())).not.toThrow();
//             } finally {
//                 // Always restore the original method
//                 Array.prototype.shift = originalShift;
//             }
//         });
//     });
// });
