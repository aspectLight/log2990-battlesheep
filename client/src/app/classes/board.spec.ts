// import { Board } from './board';
// import { BoardGrid, CanvasItem, Position, TileType, CanvasTile } from '@app/constants/edition-view.constant';
// import { convertGameSizeToNumber } from '@app/util/game-size.util';
// import { GameSize } from '@common/enums/game/game-size.enum';
// import { GameMode } from '../../../../common/enums/game/game-mode.enum';

// interface BoardAccessor {
//   tiles: CanvasTile[][];
//   items: CanvasItem[];
//   dirtyRegions: Set<Position>;
// }

// describe('Board', () => {
//     let board: Board;
//     let cellSize: number;
//     let gridSizeNumber: number;

//     beforeEach(() => {
//         cellSize = 50;

//         const tiles: CanvasTile[][] = Array.from({ length: gridSizeNumber }, (_, row) =>
//             Array.from({ length: gridSizeNumber }, (_, col): CanvasTile => ({
//               type: 'grass',  // default tile type
//               position: { row, col }
//             }))
//           );
//         const items: CanvasItem[] = [];

//         const boardGrid: BoardGrid = {
//           size: GameSize['10x10'],
//           tiles: tiles,
//           items: items,
//           mode: GameMode.CLASSIC,
//         };
//         gridSizeNumber = convertGameSizeToNumber(boardGrid.size);

//         boardGrid.tiles = Array.from({ length: gridSizeNumber }, (_, row) =>
//             Array.from({ length: gridSizeNumber }, (_, col) => ({
//                 type: 'grass',
//                 position: { row, col },
//             })),
//         );

//         boardGrid.items = [];
//         board = new Board(boardGrid, cellSize);
//     });

//     it('should initialize the board with tiles having correct positions and types', () => {
//         for (let row = 0; row < gridSizeNumber; row++) {
//             for (let col = 0; col < gridSizeNumber; col++) {
//                 const tile = board.getTileAt({ row, col });
//                 expect(tile).toBeTruthy();
//                 expect(tile.position).toEqual({ row, col });
//                 expect(tile.type).toEqual('grass');
//             }
//         }
//     });

//     it('should notify observer when markAreaDirty is called', () => {
//         let capturedDirtyRegions: Set<Position> = new Set();
//         const observer = jasmine.createSpyObj('observer', ['update']);
//         observer.update.and.callFake((dirtyRegions: Set<Position>) => {
//             capturedDirtyRegions = new Set(dirtyRegions);
//         });

//         board.addObserver(observer);

//         const testPosition: Position = { row: 2, col: 3 };
//         board.markAreaDirty([testPosition]);

//         expect(observer.update).toHaveBeenCalled();

//         let found = false;
//         capturedDirtyRegions.forEach((pos) => {
//             if (pos.row === testPosition.row && pos.col === testPosition.col) {
//                 found = true;
//             }
//         });
//         expect(found).toBeTrue();
//     });

//     it('getGridIndex should return the correct position based on coordinates', () => {
//         const pos = board.getGridIndex(75, 125);
//         expect(pos).toEqual({ row: 2, col: 1 });
//     });

//     it('should add an item to the board and mark its area dirty', () => {
//         const observer = jasmine.createSpyObj('observer', ['update']);
//         board.addObserver(observer);

//         const newItem: CanvasItem = { position: { row: 4, col: 4 }, type: 'potion' };
//         board.addItemToBoard(newItem);

//         const foundItem = board.findItemAtPosition({ row: 4, col: 4 });
//         expect(foundItem).toEqual(newItem);
//         expect(observer.update).toHaveBeenCalled();
//     });

//     it('should move an item and mark both the old and new positions as dirty', () => {
//         let capturedDirtyRegions: Set<Position> = new Set();

//         const observer = jasmine.createSpyObj('observer', ['update']);
//         observer.update.and.callFake((dirtyRegions: Set<Position>) => {
//             capturedDirtyRegions = new Set(dirtyRegions);
//         });
//         board.addObserver(observer);

//         const item: CanvasItem = { position: { row: 3, col: 3 }, type: 'potion' };
//         board.addItemToBoard(item);

//         observer.update.calls.reset();

//         const newPosition: Position = { row: 5, col: 5 };
//         board.moveItem(item, newPosition);

//         expect(item.position).toEqual(newPosition);
//         expect(observer.update).toHaveBeenCalled();

//         let oldFound = false;
//         let newFound = false;
//         capturedDirtyRegions.forEach((pos) => {
//             if (pos.row === 3 && pos.col === 3) oldFound = true;
//             if (pos.row === 5 && pos.col === 5) newFound = true;
//         });
//         expect(oldFound).toBeTrue();
//         expect(newFound).toBeTrue();
//     });

//     it('should remove an item at a given position and notify observer', () => {
//         const observer = jasmine.createSpyObj('observer', ['update']);
//         board.addObserver(observer);

//         const item: CanvasItem = { position: { row: 1, col: 1 }, type: 'potion' };
//         board.addItemToBoard(item);

//         observer.update.calls.reset();

//         board.removeItemAtPosition({ row: 1, col: 1 });
//         const foundItem = board.findItemAtPosition({ row: 1, col: 1 });
//         expect(foundItem).toBeUndefined();
//         expect(observer.update).toHaveBeenCalled();
//     });

//     it('should change the tile type at a position and mark the area dirty', () => {
//         const observer = jasmine.createSpyObj('observer', ['update']);
//         board.addObserver(observer);

//         const position: Position = { row: 0, col: 0 };
//         board.changeTileAt(position, 'water' as TileType);

//         const tile = board.getTileAt(position);
//         expect(tile.type).toEqual('water');
//         expect(observer.update).toHaveBeenCalled();
//     });

//     it('clearDirtyRegions should clear all dirty regions', () => {
//         board.markAreaDirty([{ row: 0, col: 0 }]);
//         board.clearDirtyRegions();
//         expect((board as unknown as BoardAccessor).dirtyRegions.size).toBe(0);
//     });

//     it('should do nothing if item is null', () => {
//         spyOn(board, 'markAreaDirty');

//         board.moveItem(null as unknown as CanvasItem, { row: 0, col: 0 });

//         expect(board.markAreaDirty).not.toHaveBeenCalled();
//     });

//     describe('verifyDoorRequirements', () => {
//         // Helper function to access the private tiles array
//         function getTiles(): CanvasTile[][] {
//           return (board as unknown as BoardAccessor).tiles;
//         }

//         beforeEach(() => {
//           // Reset all tiles to "grass"
//           const tiles = getTiles();
//           for (let row = 0; row < gridSizeNumber; row++) {
//             for (let col = 0; col < gridSizeNumber; col++) {
//               tiles[row][col].type = 'grass';
//             }
//           }
//         });

//         it('should return true for a door correctly placed horizontally', () => {
//           const tiles = getTiles();
//           const row = 5;
//           const col = 5;
//           // Place a door and set its left and right neighbors as walls.
//           tiles[row][col].type = 'closedDoor';
//           tiles[row][col - 1].type = 'wall';
//           tiles[row][col + 1].type = 'wall';
//           expect(board.verifyDoorRequirements()).toBeTrue();
//         });

//         it('should return true for a door correctly placed vertically', () => {
//           const tiles = getTiles();
//           const row = 5;
//           const col = 5;
//           // Place a door and set its top and bottom neighbors as walls.
//           tiles[row][col].type = 'openedDoor';
//           tiles[row - 1][col].type = 'wall';
//           tiles[row + 1][col].type = 'wall';
//           expect(board.verifyDoorRequirements()).toBeTrue();
//         });

//         it('should return false for a door not flanked by wall tiles on either axis', () => {
//           const tiles = getTiles();
//           const row = 5;
//           const col = 5;
//           // Place a door with no proper wall neighbors.
//           tiles[row][col].type = 'closedDoor';
//           // Ensure neighbors are not walls.
//           tiles[row][col - 1].type = 'grass';
//           tiles[row][col + 1].type = 'grass';
//           tiles[row - 1][col].type = 'grass';
//           tiles[row + 1][col].type = 'grass';

//           spyOn(console, 'error');
//           expect(board.verifyDoorRequirements()).toBeFalse();
//           expect(console.error).toHaveBeenCalledWith(
//             jasmine.stringMatching(`Door tile at position (${row}, ${col}) is not properly placed between two wall tiles on the same axis.`)
//           );
//         });

//         it('should return false for a door placed at the board edge (insufficient neighbors)', () => {
//             const tiles = (board as unknown as BoardAccessor).tiles;
//             tiles[0][0].type = 'closedDoor';
//             tiles[0][1].type = 'wall';

//             spyOn(console, 'error');

//             expect(board.verifyDoorRequirements()).toBeFalse();
//             expect(console.error).toHaveBeenCalledWith(
//               'Door tile at position (0, 0) is not properly placed between two wall tiles on the same axis.'
//             );
//           });

//         it('should return false if at least one door on the board is improperly placed', () => {
//           const tiles = getTiles();
//           tiles[2][2].type = 'closedDoor';
//           tiles[2][1].type = 'wall';
//           tiles[2][3].type = 'wall';

//           tiles[7][7].type = 'openedDoor';
//           spyOn(console, 'error');
//           expect(board.verifyDoorRequirements()).toBeFalse();
//         });
//       });

//       describe('verifySurfaceRequirements', () => {
//         function getTiles(): CanvasTile[][] {
//           return (board as unknown as BoardAccessor).tiles;
//         }
//         beforeEach(() => {
//           const tiles = getTiles();
//           for (let row = 0; row < gridSizeNumber; row++) {
//             for (let col = 0; col < gridSizeNumber; col++) {
//               tiles[row][col].type = 'wall'; // a non-surface type
//             }
//           }
//         });

//         it('should return true if all tiles are surface types', () => {
//           const tiles = getTiles();
//           for (let row = 0; row < gridSizeNumber; row++) {
//             for (let col = 0; col < gridSizeNumber; col++) {
//               tiles[row][col].type = 'grass';
//             }
//           }
//           expect(board.verifySurfaceRequirements()).toBeTrue();
//         });

//         it('should return false if exactly half of the tiles are surface types', () => {
//           const tiles = getTiles();
//           for (let row = 0; row < gridSizeNumber; row++) {
//             for (let col = 0; col < gridSizeNumber; col++) {
//               if (row < gridSizeNumber / 2) {
//                 tiles[row][col].type = 'grass';
//               } else {
//                 tiles[row][col].type = 'wall';
//               }
//             }
//           }
//           expect(board.verifySurfaceRequirements()).toBeFalse();
//         });

//         it('should return true if more than half of the tiles are surface types', () => {
//           const tiles = getTiles();
//           for (let row = 0; row < gridSizeNumber; row++) {
//             for (let col = 0; col < gridSizeNumber; col++) {
//               if (row < gridSizeNumber / 2) {
//                 tiles[row][col].type = 'grass'; // surface
//               } else if (row === gridSizeNumber / 2 && col === 0) {
//                 tiles[row][col].type = 'water'; // surface
//               } else {
//                 tiles[row][col].type = 'wall'; // non-surface
//               }
//             }
//           }
//           expect(board.verifySurfaceRequirements()).toBeTrue();
//         });

//         it('should return false if less than half of the tiles are surface types', () => {
//           const tiles = getTiles();
//           const totalTiles = gridSizeNumber * gridSizeNumber;
//           const targetSurfaceCount = Math.floor(totalTiles / 2) - 1;
//           let surfaceCount = 0;
//           for (let row = 0; row < gridSizeNumber; row++) {
//             for (let col = 0; col < gridSizeNumber; col++) {
//               if (surfaceCount < targetSurfaceCount) {
//                 tiles[row][col].type = 'ice'; // a valid surface type
//                 surfaceCount++;
//               } else {
//                 tiles[row][col].type = 'wall'; // non-surface
//               }
//             }
//           }
//           expect(board.verifySurfaceRequirements()).toBeFalse();
//         });
//       });

//       describe('verifyAccessibility', () => {
//         function getTiles(): CanvasTile[][] {
//           return (board as unknown as BoardAccessor).tiles;
//         }

//         beforeEach(() => {
//           const tiles = getTiles();
//           for (let row = 0; row < gridSizeNumber; row++) {
//             for (let col = 0; col < gridSizeNumber; col++) {
//               tiles[row][col].type = 'grass';
//             }
//           }
//         });

//         it('should return true when all accessible tiles are connected', () => {
//           expect(board.verifyAccessibility()).toBeTrue();
//         });

//         it('should return false when there is an isolated accessible tile', () => {
//             const tiles = (board as unknown as BoardAccessor).tiles;
//             for (let row = 0; row < gridSizeNumber; row++) {
//               for (let col = 0; col < gridSizeNumber; col++) {
//                 tiles[row][col].type = 'wall';
//               }
//             }
//             tiles[0][0].type = 'grass';
//             tiles[gridSizeNumber - 1][gridSizeNumber - 1].type = 'ice';

//             spyOn(console, 'error');

//             expect(board.verifyAccessibility()).toBeFalse();
//             expect(console.error).toHaveBeenCalledWith(
//               'Tile of type "ice" at position (9, 9) is not accessible.'
//             );
//           });

//         it('should return true when no accessible tiles exist', () => {
//           const tiles = getTiles();
//           for (let row = 0; row < gridSizeNumber; row++) {
//             for (let col = 0; col < gridSizeNumber; col++) {
//               tiles[row][col].type = 'wall';
//             }
//           }
//           expect(board.verifyAccessibility()).toBeTrue();
//         });
//       });

//       it('reset should reset all tiles to grass, clear items and mark all positions as dirty', () => {
//         // Cast board to our helper interface to access private members.
//         const boardAccessor = board as unknown as BoardAccessor;

//         // --- Arrange: Modify the board state to differ from its reset state ---

//         // Change some tile types.
//         boardAccessor.tiles[0][0].type = 'water';
//         boardAccessor.tiles[1][1].type = 'ice';

//         // Add an item.
//         boardAccessor.items.push({ position: { row: 5, col: 5 }, type: 'potion' });

//         // Spy on markAreaDirty to check its argument when reset() is called.
//         spyOn(board, 'markAreaDirty').and.callThrough();

//         // --- Act: Call reset() ---
//         board.reset();

//         // --- Assert: Check that every tile is now 'grass' ---
//         for (let row = 0; row < gridSizeNumber; row++) {
//           for (let col = 0; col < gridSizeNumber; col++) {
//             expect(board.getTileAt({ row, col }).type).toBe('grass');
//           }
//         }

//         // Assert that the items array is empty.
//         expect(boardAccessor.items.length).toBe(0);

//         // Build the expected array of all board positions.
//         const expectedPositions: Position[] = [];
//         for (let row = 0; row < gridSizeNumber; row++) {
//           for (let col = 0; col < gridSizeNumber; col++) {
//             expectedPositions.push({ row, col });
//           }
//         }

//         // Assert that markAreaDirty was called with all positions.
//         expect(board.markAreaDirty).toHaveBeenCalledWith(expectedPositions);
//       });

// });
