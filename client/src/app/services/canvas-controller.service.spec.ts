// import { TestBed } from '@angular/core/testing';
// import { CanvasControllerService } from './canvas-controller.service';
// import { TileSelection } from '@app/classes/tile-selection';
// import { BoardGrid, DragState, CanvasItem, Position, CanvasTile } from '@app/constants/edition-view.constant';
// import { GameMode } from '../../../../common/enums/game/game-mode.enum';
// import { Board } from '@app/classes/board';
// import { CanvasRenderer } from '@app/classes/canvas-renderer';
// import { convertGameSizeToNumber } from '@app/util/game-size.util';
// import { GameSize } from '@common/enums/game/game-size.enum';

// // Define an interface that exposes the private members needed for testing.
// interface CanvasControllerServiceInternal {
//   board: Board;
//   lastGridPosition: Position;
//   interactionState: {
//     draggedItem: CanvasItem | null;
//     dragStartPosition: Position | null;
//     isDrawing: boolean;
//     isRightDeleting: boolean;
//   };
//   findAdjacentEmptyCell(startPos: Position): Position | null;
//   getGridPosition(x: number, y: number): Position;
//   isSamePosition(pos: Position): boolean;
//   deleteTile(pos: Position): void;
// }

// describe('CanvasControllerService', () => {
//   let service: CanvasControllerService;
//   let tileSelection: TileSelection;
//   let fakeCanvas: HTMLCanvasElement;
//   let boardGrid: BoardGrid;
//   let boardStub: Partial<Board>;

//   beforeEach(() => {
//     TestBed.configureTestingModule({
//       providers: [TileSelection],
//     });
//     service = TestBed.inject(CanvasControllerService);
//     tileSelection = TestBed.inject(TileSelection);

//     fakeCanvas = document.createElement('canvas');
//     fakeCanvas.width = 500;
//     fakeCanvas.height = 500;
//     service = new CanvasControllerService(tileSelection);

//     // Create a board stub as a Partial<Board>
//     boardStub = {
//       getGridIndex: jasmine.createSpy('getGridIndex').and.callFake((offsetX: number, offsetY: number) => ({ row: offsetY, col: offsetX })),
//       changeTileAt: jasmine.createSpy('changeTileAt'),
//       findItemAtPosition: jasmine.createSpy('findItemAtPosition').and.returnValue(undefined),
//       getTileAt: jasmine.createSpy('getTileAt'),
//       moveItem: jasmine.createSpy('moveItem'),
//       getBoardSize: () => GameSize['10x10'],
//     };

//     // Cast service to our internal interface to assign private members
//     const internalService = service as unknown as CanvasControllerServiceInternal;
//     internalService.board = boardStub as Board;
//     internalService.lastGridPosition = { row: 0, col: 0 };
//     internalService.interactionState = {
//       draggedItem: null,
//       dragStartPosition: null,
//       isDrawing: false,
//       isRightDeleting: false,
//     };

//     // Spy on findAdjacentEmptyCell (if needed)
//     spyOn(service as unknown as CanvasControllerServiceInternal, 'findAdjacentEmptyCell').and.returnValue(null);

//     // Create a dummy BoardGrid
//     const tiles: CanvasTile[][] = Array.from({ length: 10 }, (_, row) =>
//       Array.from({ length: 10 }, (_, col): CanvasTile => ({
//         type: 'grass',  // default tile type
//         position: { row, col },
//       }))
//     );
//     const items: CanvasItem[] = [];

//     boardGrid = {
//       size: GameSize['10x10'],
//       tiles: tiles,
//       items: items,
//       mode: GameMode.CLASSIC,
//     };

//     // Ensure no items initially.
//     boardGrid.items = [];
//   });

//   it('should be created', () => {
//     expect(service).toBeTruthy();
//   });

//   it('should return null if no adjacent position is found', () => {
//     const startPos: Position = { row: 3, col: 3 };

//     // Spy on findAdjacentPosition to always return null.
//     const spyAdjacent = spyOn(service as unknown as CanvasControllerServiceInternal, 'findAdjacentEmptyCell').and.returnValue(null);

//     // Determine the maximum distance based on board size.
//     const maxDistance = convertGameSizeToNumber(boardStub.getBoardSize!());
//     const result = (service as unknown as CanvasControllerServiceInternal).findAdjacentEmptyCell(startPos);
//     expect(result).toBeNull();
//     // We expect findAdjacentPosition to be called once for each distance up to maxDistance.
//     expect(spyAdjacent.calls.count()).toEqual(maxDistance);
//   });

//   it('should call deleteTile with the new position when right-deleting is active and right button is pressed', () => {
//     spyOn(service as unknown as CanvasControllerServiceInternal, 'getGridPosition').and.returnValue({ row: 7, col: 7 });
//     spyOn(service as unknown as CanvasControllerServiceInternal, 'isSamePosition').and.returnValue(false);
//     (service as unknown as CanvasControllerServiceInternal).interactionState = {
//       draggedItem: null,
//       dragStartPosition: null,
//       isDrawing: false,
//       isRightDeleting: true,
//     };

//     const deleteTileSpy = spyOn(service as unknown as CanvasControllerServiceInternal, 'deleteTile');

//     const fakeEvent = {
//       offsetX: 50,
//       offsetY: 50,
//       buttons: 2,
//     } as MouseEvent;

//     service.onMouseMove(fakeEvent);
//     expect(deleteTileSpy).toHaveBeenCalledWith({ row: 7, col: 7 });
//   });

// //   it('should call event.preventDefault and return null when event.button is not 0 or 2', () => {
// //     const fakeEvent = {
// //       offsetX: 10,
// //       offsetY: 20,
// //       button: 3,
// //       preventDefault: jasmine.createSpy('preventDefault'),
// //     } as MouseEvent;

// //     const result = service.onMouseDown(fakeEvent);
// //     expect(fakeEvent.preventDefault).toHaveBeenCalled();
// //     expect(result).toBeNull();
// //   });

//   describe('load', () => {
//     beforeEach(() => {
//       spyOn(Board.prototype, 'initialRender');
//       spyOn(CanvasRenderer.prototype, 'init');
//     });

//     it('should initialize the board and canvas', () => {
//       service.load(fakeCanvas, boardGrid);

//       expect(CanvasRenderer.prototype.init).toHaveBeenCalledWith(fakeCanvas);
//       expect(Board.prototype.initialRender).toHaveBeenCalled();
//     });
//   });

//     it('should return null if no adjacent position is found', () => {
//         const startPos: Position = { row: 3, col: 3 };

//         // Spy on findAdjacentPosition to always return null.
//         const spyAdjacent = spyOn(service as any, 'findAdjacentPosition').and.returnValue(null);

//         // Determine the maximum distance based on board size.
//         const maxDistance = convertGameSizeToNumber(boardStub.getBoardSize!());
//         const result = (service as any).findAdjacentEmptyCell(startPos);
//         expect(result).toBeNull();
//         // We expect findAdjacentPosition to be called once for each distance up to maxDistance.
//         expect(spyAdjacent.calls.count()).toEqual(maxDistance);
//     });

//     it('should call deleteTile with the new position when right-deleting is active and right button is pressed', () => {
//         spyOn(service as any, 'getGridPosition').and.returnValue({ row: 7, col: 7 });
//         spyOn(service as any, 'isSamePosition').and.returnValue(false);
//         (service as any).interactionState = {
//             draggedItem: null,
//             dragStartPosition: null,
//             isDrawing: false,
//             isRightDeleting: true,
//         };

//         const deleteTileSpy = spyOn(service as any, 'deleteTile');

//         const fakeEvent = {
//             offsetX: 50,
//             offsetY: 50,
//             buttons: 2,
//         } as any as MouseEvent;

//         service.onMouseMove(fakeEvent);
//         expect(deleteTileSpy).toHaveBeenCalledWith({ row: 7, col: 7 });
//     });

//     it('should call event.preventDefault and return null when event.button is not 0 or 2', () => {
//         const fakeEvent = {
//             offsetX: 10,
//             offsetY: 20,
//             button: 3,
//             preventDefault: jasmine.createSpy('preventDefault'),
//         } as any as MouseEvent;

//         const result = service.onMouseDown(fakeEvent);
//         expect(fakeEvent.preventDefault).toHaveBeenCalled();
//         expect(result).toBeNull();
//     });

//     describe('load', () => {
//         beforeEach(() => {
//             spyOn(Board.prototype, 'initialRender');
//             spyOn(CanvasRenderer.prototype, 'init');
//         });

//         it('should initialize the board and canvas', () => {
//             service.load(fakeCanvas, boardGrid);

//             expect(CanvasRenderer.prototype.init).toHaveBeenCalledWith(fakeCanvas);
//             expect(Board.prototype.initialRender).toHaveBeenCalled();
//         });
//     });

//     describe('onMouseHover', () => {
//         beforeEach(() => {
//             service.load(fakeCanvas, boardGrid);
//             (service as any).board.getGridIndex = (x: number, y: number) => ({ row: 0, col: 0 });
//             (service as any).board.findItemAtPosition = (pos: { row: number; col: number }) => null;
//         });

//         it('should call event.preventDefault', () => {
//             const fakeEvent = { preventDefault: jasmine.createSpy('preventDefault') } as unknown as DragEvent;
//             service.onDragOver(fakeEvent);
//             expect(fakeEvent.preventDefault).toHaveBeenCalled();
//         });

//         it('should return null when no item is found', () => {
//             const fakeEvent = {
//                 offsetX: 10,
//                 offsetY: 10,
//             } as MouseEvent;
//             const result = service.onMouseHover(fakeEvent);
//             expect(result).toBeNull();
//         });

//         it('should return item info when an item is found', () => {
//             const fakeItem: CanvasItem = { type: 'potion', position: { row: 0, col: 0 } };
//             (service as any).board.findItemAtPosition = (pos: { row: number; col: number }) => fakeItem;
//             const fakeEvent = {
//                 offsetX: 10,
//                 offsetY: 10,
//             } as MouseEvent;
//             const result = service.onMouseHover(fakeEvent);
//             expect(result).toEqual({ type: fakeItem.type, position: fakeItem.position });
//         });
//     });

//     describe('onDrop', () => {
//         beforeEach(() => {
//             service.load(fakeCanvas, boardGrid);
//             (service as any).board.getGridIndex = () => ({ row: 1, col: 1 });
//             spyOn<any>(service, 'isValidDropPosition').and.returnValue(true);
//             spyOn((service as any).board, 'addItemToBoard');
//         });

//         it('should return success and add an item on a valid drop', () => {
//             const dataTransfer = { getData: (format: string) => 'potion' };
//             const fakeEvent = {
//                 preventDefault: () => {},
//                 offsetX: 20,
//                 offsetY: 20,
//                 dataTransfer,
//             } as DragEvent;

//             const result = service.onDrop(fakeEvent);
//             expect(result).toEqual({ state: DragState.Success, type: 'potion' });
//             expect((service as any).board.addItemToBoard).toHaveBeenCalled();
//         });

//         it('should return failure if drop position is invalid', () => {
//             (service as any).isValidDropPosition = () => false;
//             const dataTransfer = { getData: (format: string) => 'bush' };
//             const fakeEvent = {
//                 preventDefault: () => {},
//                 offsetX: 20,
//                 offsetY: 20,
//                 dataTransfer,
//             } as DragEvent;

//             const result = service.onDrop(fakeEvent);
//             expect(result).toEqual({ state: DragState.Failed, type: 'potion' });
//         });
//     });

//     describe('onMouseDown', () => {
//         beforeEach(() => {
//             service.load(fakeCanvas, boardGrid);
//             (service as any).board.getGridIndex = () => ({ row: 2, col: 2 });
//         });

//         it('should handle left-click correctly (starting drag when no tile selection)', () => {
//             spyOn(tileSelection, 'getSelectedTile').and.returnValue(null);
//             const fakeItem: CanvasItem = { type: 'potion', position: { row: 2, col: 2 } };
//             (service as any).board.findItemAtPosition = () => fakeItem;
//             const fakeEvent = {
//                 button: 0,
//                 offsetX: 100,
//                 offsetY: 100,
//                 preventDefault: () => {},
//             } as MouseEvent;

//             const result = service.onMouseDown(fakeEvent);
//             expect(result).toBeNull();
//             expect((service as any).interactionState.draggedItem).toEqual(fakeItem);
//         });

//         it('should handle right-click by deleting an item if present', () => {
//             const fakeItem: CanvasItem = { type: 'potion', position: { row: 2, col: 2 } };
//             (service as any).board.findItemAtPosition = () => fakeItem;
//             spyOn((service as any).board, 'removeItemAtPosition');

//             const fakeEvent = {
//                 button: 2,
//                 offsetX: 100,
//                 offsetY: 100,
//                 preventDefault: () => {},
//             } as MouseEvent;

//             const result = service.onMouseDown(fakeEvent);
//             expect(result).toEqual({ type: fakeItem.type });
//             expect((service as any).board.removeItemAtPosition).toHaveBeenCalledWith({ row: 2, col: 2 });
//         });
//     });

//     describe('calculateNewPosition', () => {
//         it('should return the correct new position based on offsets', () => {
//             const initialPosition: Position = { row: 2, col: 3 };
//             const rowOffset = 4;
//             const colOffset = -1;
//             const newPosition: Position = (service as any).calculateNewPosition(initialPosition, rowOffset, colOffset);
//             expect(newPosition).toEqual({ row: 6, col: 2 });
//         });
//     });

//     describe('isValidGridPosition', () => {
//         it('should return true for a position at the edge of the grid', () => {
//             const edgePos: Position = { row: 9, col: 9 };
//             const result = (service as any).isValidGridPosition(edgePos);
//             expect(result).toBeTrue();
//         });

//         it('should return false for a position with row equal to gridSize', () => {
//             const invalidPos: Position = { row: 10, col: 5 };
//             const result = (service as any).isValidGridPosition(invalidPos);
//             expect(result).toBeFalse();
//         });

//         it('should return false for a position with negative row', () => {
//             const invalidPos: Position = { row: -1, col: 5 };
//             const result = (service as any).isValidGridPosition(invalidPos);
//             expect(result).toBeFalse();
//         });
//     });

//     describe('isValidDropPosition', () => {
//         const testPosition: Position = { row: 0, col: 0 };

//         it('should return false if an item exists at the position', () => {
//             (boardStub.findItemAtPosition! as jasmine.Spy).and.returnValue({ type: 'potion', position: testPosition });
//             // It doesn’t matter what getTileAt returns here.
//             (boardStub.getTileAt! as jasmine.Spy).and.returnValue({ type: 'grass', position: testPosition });

//             const result = (service as any).isValidDropPosition(testPosition);
//             expect(result).toBeFalse();
//         });

//         it('should return false if the tile at the position is "sand"', () => {
//             (boardStub.findItemAtPosition! as jasmine.Spy).and.returnValue(null);
//             (boardStub.getTileAt! as jasmine.Spy).and.returnValue({ type: 'sand', position: testPosition });

//             const result = (service as any).isValidDropPosition(testPosition);
//             expect(result).toBeFalse();
//         });

//         it('should return true if no item exists and the tile is not "sand"', () => {
//             (boardStub.findItemAtPosition! as jasmine.Spy).and.returnValue(null);
//             (boardStub.getTileAt! as jasmine.Spy).and.returnValue({ type: 'grass', position: testPosition });

//             const result = (service as any).isValidDropPosition(testPosition);
//             expect(result).toBeTrue();
//         });
//     });

//     it('should return the first adjacent position that qualifies', () => {
//         const position = { row: 5, col: 5 };
//         const distance = 1;

//         spyOn(service as any, 'calculateNewPosition').and.callThrough();

//         spyOn(service as any, 'isValidGridPosition').and.returnValue(true);
//         spyOn(service as any, 'isValidDropPosition').and.callFake((pos: { row: number; col: number }) => {
//             if (pos.row === 4 && pos.col === 4) {
//                 return false;
//             }
//             return true;
//         });

//         const result = (service as any).findAdjacentPosition(position, distance);
//         expect(result).toEqual({ row: 4, col: 4 });
//     });

//     // it('should return null if no adjacent candidate qualifies', () => {
//     //     // Arrange:
//     //     const position = { row: 5, col: 5 };
//     //     const distance = 1;

//     //     spyOn(service as any, 'calculateNewPosition').and.callThrough();
//     //     spyOn(service as any, 'isValidGridPosition').and.returnValue(true);
//     //     spyOn(service as any, 'isValidDropPosition').and.returnValue(true);

//     //     const result = (service as any).findAdjacentPosition(position, distance);

//     //     expect(result).toBeNull();
//     // });

//     describe('getGridPosition', () => {
//         it('should return the grid position based on event offset', () => {
//             const fakeEvent = { offsetX: 10, offsetY: 20 } as MouseEvent;
//             const pos = (service as any).getGridPosition(fakeEvent);
//             expect(boardStub.getGridIndex).toHaveBeenCalledWith(10, 20);
//             expect(pos).toEqual({ row: 20, col: 10 });
//         });
//     });

//     describe('isSamePosition', () => {
//         it('should return true if the provided position matches lastGridPosition', () => {
//             (service as any).lastGridPosition = { row: 5, col: 5 };
//             const result = (service as any).isSamePosition({ row: 5, col: 5 });
//             expect(result).toBeTrue();
//         });

//         it('should return false if the positions differ', () => {
//             (service as any).lastGridPosition = { row: 5, col: 5 };
//             const result = (service as any).isSamePosition({ row: 4, col: 5 });
//             expect(result).toBeFalse();
//         });
//     });

//     // describe('handleDraggedItem', () => {
//     //     let fakeEvent: MouseEvent;
//     //     beforeEach(() => {
//     //         // Create a fake event.
//     //         fakeEvent = { offsetX: 50, offsetY: 60 } as MouseEvent;
//     //         // Stub getGridIndex to return a specific new position.
//     //         boardStub.getGridIndex.and.returnValue({ row: 2, col: 3 });
//     //         // By default, simulate that no item exists at the new position.
//     //         boardStub.findItemAtPosition.and.returnValue(null);
//     //         // Set a dragged item.
//     //         (service as any).interactionState.draggedItem = { type: 'bush', position: { row: 1, col: 1 } };
//     //     });

//     //     it('should not call moveItem if new position equals dragStartPosition', () => {
//     //         const samePosition = boardStub.getGridIndex(fakeEvent.offsetX, fakeEvent.offsetY);
//     //         (service as any).interactionState.dragStartPosition = samePosition;

//     //         (service as any).handleDraggedItem(fakeEvent, { row: 100, col: 200 });

//     //         expect(boardStub.moveItem).not.toHaveBeenCalled();
//     //         expect((service as any).interactionState.dragStartPosition).toBe(samePosition);
//     //     });

//     //     it('should call moveItem and update dragStartPosition when new position is different', () => {
//     //         // line 158 but not entering
//     //         // Ensure a different new position is returned each time.
//     //         boardStub.getGridIndex.and.callFake(() => ({ row: 4, col: 5 }));

//     //         // Ensure dragStartPosition is a separate object.
//     //         (service as any).interactionState.dragStartPosition = { row: 1, col: 1 };

//     //         (service as any).handleDraggedItem(fakeEvent, { row: 100, col: 200 });

//     //         console.log('newPosition:', boardStub.getGridIndex(fakeEvent.offsetX, fakeEvent.offsetY));
//     //         console.log('dragStartPosition:', (service as any).interactionState.dragStartPosition);

//     //         expect(boardStub.moveItem).toHaveBeenCalledWith((service as any).interactionState.draggedItem, { row: 4, col: 5 });

//     //         expect((service as any).interactionState.dragStartPosition).toEqual({ row: 4, col: 5 });
//     //     });
//     // });

//     // describe('deleteTile', () => {
//     //     it('should call board.changeTileAt with DefaultTileType for the given position', () => {
//     //         const testPos: Position = { row: 3, col: 4 };
//     //         (service as any).deleteTile(testPos);
//     //         expect(boardStub.changeTileAt).toHaveBeenCalledWith(testPos, DefaultTileType);
//     //     });
//     // });

//     // describe('drawTile', () => {
//     //     it('should call board.changeTileAt with the selected tile if one is selected', () => {
//     //         const testPos: Position = { row: 2, col: 2 };
//     //         spyOn(service['tileSelection'], 'getSelectedTile').and.returnValue('grass');
//     //         (service as any).drawTile(testPos);
//     //         expect(boardStub.changeTileAt).toHaveBeenCalledWith(testPos, 'grass');
//     //     });

//     //     it('should not call board.changeTileAt if no tile is selected', () => {
//     //         const testPos: Position = { row: 2, col: 2 };
//     //         spyOn(service['tileSelection'], 'getSelectedTile').and.returnValue(null);
//     //         (service as any).drawTile(testPos);
//     //         expect(boardStub.changeTileAt).not.toHaveBeenCalled();
//     //     });
//     // });

//     // it('should call changeTileAt and set isDrawing true when an item exists and a tile is selected', () => {
//     //     const item: CanvasItem = { type: 'potion', position: { row: 1, col: 1 } };
//     //     const selectedTile: TileType = 'grass'; // a valid tile type
//     //     const pos: Position = { row: 2, col: 2 };

//     //     const result = (service as any).handleLeftClick(item, selectedTile, pos);

//     //     // Branch: item && selectedTile
//     //     expect(boardStub.changeTileAt).toHaveBeenCalledWith(pos, selectedTile);
//     //     expect((service as any).interactionState.isDrawing).toBeTrue();
//     //     expect(result).toBeNull();
//     // });

//     // it('should set draggedItem and dragStartPosition when an item exists and no tile is selected', () => {
//     //     const item: CanvasItem = { type: 'potion', position: { row: 1, col: 1 } };
//     //     const selectedTile: TileType | null = null;
//     //     const pos: Position = { row: 3, col: 3 };

//     //     const result = (service as any).handleLeftClick(item, selectedTile, pos);

//     //     // Branch: item && !selectedTile
//     //     expect((service as any).interactionState.draggedItem).toEqual(item);
//     //     expect((service as any).interactionState.dragStartPosition).toEqual(pos);
//     //     expect(boardStub.changeTileAt).not.toHaveBeenCalled();
//     //     expect(result).toBeNull();
//     // });

//     // it('should set isDrawing true and call changeTileAt when no item exists and a tile is selected', () => {
//     //     const item: CanvasItem | undefined = undefined;
//     //     const selectedTile: TileType = 'water';
//     //     const pos: Position = { row: 4, col: 4 };

//     //     const result = (service as any).handleLeftClick(item, selectedTile, pos);

//     //     // Branch: !item && (selectedTile !== null)
//     //     expect((service as any).interactionState.isDrawing).toBeTrue();
//     //     expect(boardStub.changeTileAt).toHaveBeenCalledWith(pos, selectedTile);
//     //     expect(result).toBeNull();
//     // });

//     // it('should set isDrawing true and not call changeTileAt when no item exists and no tile is selected', () => {
//     //     const item: CanvasItem | undefined = undefined;
//     //     const selectedTile: TileType | null = null;
//     //     const pos: Position = { row: 5, col: 5 };

//     //     const result = (service as any).handleLeftClick(item, selectedTile, pos);

//     //     expect((service as any).interactionState.isDrawing).toBeTrue();
//     //     expect(boardStub.changeTileAt).not.toHaveBeenCalled();
//     //     expect(result).toBeNull();
//     // });

//     // describe('onMouseUp', () => {
//     //     it('should set isRightDeleting false and isDrawing false when no draggedItem exists and event.button === 2', () => {
//     //         // Arrange: no draggedItem, with isDrawing true and isRightDeleting true.
//     //         (service as any).interactionState = {
//     //             draggedItem: null,
//     //             dragStartPosition: null,
//     //             isDrawing: true,
//     //             isRightDeleting: true,
//     //         };
//     //         const event: MouseEvent = { button: 2 } as MouseEvent;

//     //         // Act:
//     //         service.onMouseUp(event);

//     //         // Assert:
//     //         expect((service as any).interactionState.isRightDeleting).toBeFalse();
//     //         expect((service as any).interactionState.isDrawing).toBeFalse();
//     //     });

//     //     it('should nullify draggedItem and leave isDrawing unchanged when a draggedItem exists and event.button !== 2', () => {
//     //         // Arrange: draggedItem exists; isDrawing true.
//     //         (service as any).interactionState = {
//     //             draggedItem: { type: 'potion', position: { row: 1, col: 1 } } as CanvasItem,
//     //             dragStartPosition: { row: 1, col: 1 },
//     //             isDrawing: true,
//     //             isRightDeleting: false,
//     //         };
//     //         const event: MouseEvent = { button: 0 } as MouseEvent;

//     //         // Act:
//     //         service.onMouseUp(event);

//     //         // Assert:
//     //         expect((service as any).interactionState.draggedItem).toBeNull();
//     //         expect((service as any).interactionState.isDrawing).toBeTrue();
//     //     });

//     //     it('should set isRightDeleting false and nullify draggedItem when draggedItem exists and event.button === 2', () => {
//     //         // Arrange: draggedItem exists; isDrawing true; isRightDeleting true.
//     //         (service as any).interactionState = {
//     //             draggedItem: { type: 'potion', position: { row: 1, col: 1 } } as CanvasItem,
//     //             dragStartPosition: { row: 1, col: 1 },
//     //             isDrawing: true,
//     //             isRightDeleting: true,
//     //         };
//     //         const event: MouseEvent = { button: 2 } as MouseEvent;

//     //         // Act:
//     //         service.onMouseUp(event);

//     //         // Assert:
//     //         expect((service as any).interactionState.isRightDeleting).toBeFalse();
//     //         expect((service as any).interactionState.draggedItem).toBeNull();
//     //         // Because we return early in this branch, isDrawing remains unchanged.
//     //         expect((service as any).interactionState.isDrawing).toBeTrue();
//     //     });
//     // });

//     // // ----- onMouseMove Tests -----
//     // describe('onMouseMove', () => {
//     //     let fakeEvent: MouseEvent;

//     //     beforeEach(() => {
//     //         // Create a default fake MouseEvent.
//     //         fakeEvent = { offsetX: 100, offsetY: 200, buttons: 1 } as MouseEvent;
//     //         // Reset lastGridPosition to a known value.
//     //         (service as any).lastGridPosition = { row: 0, col: 0 };
//     //     });

//     //     it('should do nothing if isSamePosition returns true', () => {
//     //         // Arrange:
//     //         // Force getGridPosition to return a specific position.
//     //         spyOn(service as any, 'getGridPosition').and.returnValue({ row: 10, col: 10 });
//     //         // Simulate that the new position is the same as lastGridPosition.
//     //         spyOn(service as any, 'isSamePosition').and.returnValue(true);
//     //         const handleDraggedSpy = spyOn(service as any, 'handleDraggedItem');
//     //         const deleteTileSpy = spyOn(service as any, 'deleteTile');
//     //         const drawTileSpy = spyOn(service as any, 'drawTile');

//     //         // Act:
//     //         service.onMouseMove(fakeEvent);

//     //         // Assert:
//     //         expect(handleDraggedSpy).not.toHaveBeenCalled();
//     //         expect(deleteTileSpy).not.toHaveBeenCalled();
//     //         expect(drawTileSpy).not.toHaveBeenCalled();
//     //         // lastGridPosition remains unchanged.
//     //         expect((service as any).lastGridPosition).toEqual({ row: 0, col: 0 });
//     //     });

//     //     it('should call handleDraggedItem if a draggedItem exists and position is new', () => {
//     //         // Arrange:
//     //         spyOn(service as any, 'getGridPosition').and.returnValue({ row: 5, col: 5 });
//     //         spyOn(service as any, 'isSamePosition').and.returnValue(false);
//     //         const handleDraggedSpy = spyOn(service as any, 'handleDraggedItem');
//     //         // Set draggedItem.
//     //         (service as any).interactionState.draggedItem = { type: 'potion', position: { row: 1, col: 1 } } as CanvasItem;
//     //         // Ensure no deletion or drawing occurs.
//     //         (service as any).interactionState.isRightDeleting = false;
//     //         (service as any).interactionState.isDrawing = false;

//     //         // Act:
//     //         service.onMouseMove(fakeEvent);

//     //         // Assert:
//     //         expect(handleDraggedSpy).toHaveBeenCalledWith(fakeEvent, { row: 5, col: 5 });
//     //         expect((service as any).lastGridPosition).toEqual({ row: 5, col: 5 });
//     //     });

//     //     it('should call drawTile if isDrawing is true and not in right-deleting mode', () => {
//     //         // Arrange:
//     //         spyOn(service as any, 'getGridPosition').and.returnValue({ row: 8, col: 8 });
//     //         spyOn(service as any, 'isSamePosition').and.returnValue(false);
//     //         const drawTileSpy = spyOn(service as any, 'drawTile');
//     //         (service as any).interactionState.draggedItem = null;
//     //         (service as any).interactionState.isRightDeleting = false;
//     //         (service as any).interactionState.isDrawing = true;

//     //         service.onMouseMove(fakeEvent);

//     //         // Assert:
//     //         expect(drawTileSpy).toHaveBeenCalledWith({ row: 8, col: 8 });
//     //         expect((service as any).lastGridPosition).toEqual({ row: 8, col: 8 });
//     //     });
//     // });
// });
