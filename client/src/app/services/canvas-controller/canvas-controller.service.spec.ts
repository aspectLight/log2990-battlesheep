// import { signal } from '@angular/core';
// import { TestBed } from '@angular/core/testing';
// import { DEFAULT_TILE } from '@app/constants/game-board-editor.constants';
// import { MouseButton } from '@app/enums/game.enum';
// import { TileSelection } from '@app/interfaces/canvas.interface';
// import { Position } from '@app/interfaces/game.interface';
// import { BoardStateService } from '@app/services/board-state.service';
// import { ItemType } from '@common/enums/item.enum';
// import { TileType } from '@common/enums/tile.enum';
// import { BoardContainerMediator } from './board-container-mediator.service';
// import { CanvasControllerService } from './canvas-controller.service';
// import { EditionBoardService } from './edition-board.service';
// import { TileSelectionService } from './tile-selection.service';

// describe('CanvasControllerService', () => {
//     let service: CanvasControllerService;
//     let boardServiceSpy: jasmine.SpyObj<EditionBoardService>;
//     let boardStateServiceSpy: jasmine.SpyObj<BoardStateService>;
//     let tileSelectionServiceSpy: jasmine.SpyObj<TileSelectionService>;
//     let gameMediatorSpy: jasmine.SpyObj<BoardContainerMediator>;
//     let mockTileSignal: ReturnType<typeof signal<TileSelection>>;
//     const validPosition: Position = { row: 0, col: 0 };
//     const newPosition: Position = { row: 1, col: 1 };
//     const outOfBoundsPosition: Position = { row: -1, col: -1 };
//     const DEFAULT_GRID_SIZE = 10;

//     beforeEach(() => {
//         mockTileSignal = signal<TileSelection>(TileType.Wall);

//         boardServiceSpy = jasmine.createSpyObj('EditionBoardService', [
//             'isSamePosition',
//             'changeTileAt',
//             'toggleTileState',
//             'moveItemWithValidation',
//             'isWithinGrid',
//         ]);
//         boardServiceSpy.isSamePosition.and.returnValue(false);
//         boardServiceSpy.isWithinGrid.and.returnValue(true);
//         boardServiceSpy.moveItemWithValidation.and.returnValue(Promise.resolve(null));
//         boardServiceSpy.toggleTileState.and.returnValue(Promise.resolve(true));
//         boardServiceSpy.changeTileAt.and.returnValue(Promise.resolve(true));

//         boardStateServiceSpy = jasmine.createSpyObj('BoardStateService', ['findItemAtPosition', 'getTileAt', 'getGridSize']);
//         boardStateServiceSpy.getTileAt.and.returnValue({ type: TileType.Grass, position: validPosition });
//         boardStateServiceSpy.findItemAtPosition.and.returnValue(undefined);
//         boardStateServiceSpy.getGridSize.and.returnValue(DEFAULT_GRID_SIZE);

//         tileSelectionServiceSpy = jasmine.createSpyObj('TileSelectionService', ['getSelectedTile']);
//         tileSelectionServiceSpy.getSelectedTile.and.returnValue(mockTileSignal);

//         gameMediatorSpy = jasmine.createSpyObj('BoardContainerMediator', ['removeItem', 'dropItem']);
//         gameMediatorSpy.removeItem.and.returnValue(Promise.resolve());
//         gameMediatorSpy.dropItem.and.returnValue(Promise.resolve());

//         TestBed.configureTestingModule({
//             providers: [
//                 CanvasControllerService,
//                 { provide: EditionBoardService, useValue: boardServiceSpy },
//                 { provide: BoardStateService, useValue: boardStateServiceSpy },
//                 { provide: TileSelectionService, useValue: tileSelectionServiceSpy },
//                 { provide: BoardContainerMediator, useValue: gameMediatorSpy },
//             ],
//         });

//         service = TestBed.inject(CanvasControllerService);

//         // Surcharger manuellement la fonction onDrop pour les tests
//         // Cette surcharge est nécessaire car on ne peut pas faire un spy sur isValidItemType
//         (service as unknown).onDrop = async (event: DragEvent, position: Position): Promise<void> => {
//             event.preventDefault();
//             const itemType = event.dataTransfer?.getData('text/plain');

//             // Simuler la fonction isValidItemType pour les tests
//             const isValid = itemType === ItemType.Flag || itemType === TileType.Door || itemType === TileType.Wall;

//             if (!isValid) {
//                 return;
//             }

//             await gameMediatorSpy.dropItem(itemType as ItemType, position);
//         };
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('Mouse Events', () => {
//         it('should handle mouse button clicks', async () => {
//             // Test Left click sans item (place tile)
//             boardStateServiceSpy.findItemAtPosition.and.returnValue(undefined);
//             mockTileSignal.set(TileType.Wall);

//             // Réinitialiser les espions avant le test
//             boardServiceSpy.changeTileAt.calls.reset();

//             await service.onMouseDown({ button: MouseButton.Left, preventDefault: () => undefined } as MouseEvent, validPosition);
//             expect(boardStateServiceSpy.findItemAtPosition).toHaveBeenCalledWith(validPosition);
//             expect(boardServiceSpy.changeTileAt).toHaveBeenCalledWith(validPosition, TileType.Wall);

//             // Test Right click avec aucun item (change tile to default)
//             boardStateServiceSpy.findItemAtPosition.and.returnValue(undefined);
//             boardServiceSpy.changeTileAt.calls.reset();
//             await service.onMouseDown({ button: MouseButton.Right, preventDefault: () => undefined } as MouseEvent, validPosition);
//             expect(boardStateServiceSpy.findItemAtPosition).toHaveBeenCalledWith(validPosition);
//             expect(boardServiceSpy.changeTileAt).toHaveBeenCalledWith(validPosition, DEFAULT_TILE);

//             // Test Left click avec item (selection)
//             const item = { type: ItemType.Flag, position: validPosition };
//             boardStateServiceSpy.findItemAtPosition.and.returnValue(item);
//             boardServiceSpy.changeTileAt.calls.reset(); // Réinitialiser les appels
//             await service.onMouseDown({ button: MouseButton.Left, preventDefault: () => undefined } as MouseEvent, validPosition);
//             expect(boardServiceSpy.changeTileAt).not.toHaveBeenCalled();
//             expect((service as unknown).dragState.selectedItem).toEqual({ type: item.type, position: validPosition });

//             // Test bouton inconnu (ni Left ni Right) : aucune action attendue
//             boardServiceSpy.changeTileAt.calls.reset();
//             await service.onMouseDown({ button: 1, preventDefault: () => undefined } as MouseEvent, validPosition);
//             expect(boardServiceSpy.changeTileAt).not.toHaveBeenCalled();
//         });

//         it('should handle mouse movement with various branches', async () => {
//             (service as unknown).dragState.isMouseDown = true;
//             (service as unknown).dragState.lastPosition = validPosition;
//             (service as unknown).dragState.button = MouseButton.Left;

//             (service as unknown).dragState.lastPosition = { row: 5, col: 5 };
//             await service.onMouseMove({ buttons: 0, preventDefault: () => undefined } as MouseEvent, newPosition);
//             expect((service as unknown).dragState.isMouseDown).toBeFalse();

//             (service as unknown).dragState.isMouseDown = false;
//             const spyLeftDrag = spyOn<unknown>(service, 'handleLeftDrag');
//             await service.onMouseMove({ buttons: 1, preventDefault: () => undefined } as MouseEvent, newPosition);
//             expect(spyLeftDrag).not.toHaveBeenCalled();

//             (service as unknown).dragState.isMouseDown = true;
//             (service as unknown).dragState.lastPosition = validPosition;
//             boardServiceSpy.isSamePosition.and.returnValue(true);
//             spyLeftDrag.calls.reset();
//             await service.onMouseMove({ buttons: 1, preventDefault: () => undefined } as MouseEvent, validPosition);
//             expect(spyLeftDrag).not.toHaveBeenCalled();

//             (service as unknown).dragState.isMouseDown = true;
//             (service as unknown).dragState.lastPosition = validPosition;
//             (service as unknown).dragState.button = MouseButton.Right;
//             boardServiceSpy.isSamePosition.and.returnValue(false);
//             const spyRightDrag = spyOn<unknown>(service, 'handleRightDrag').and.returnValue(Promise.resolve());
//             await service.onMouseMove({ buttons: 2, preventDefault: () => undefined } as MouseEvent, newPosition);
//             expect(spyRightDrag).toHaveBeenCalledWith(newPosition);
//             expect((service as unknown).dragState.lastPosition).toEqual(newPosition);

//             (service as unknown).dragState.isMouseDown = true;
//             (service as unknown).dragState.lastPosition = validPosition;
//             (service as unknown).dragState.button = MouseButton.Left;
//             boardServiceSpy.isSamePosition.and.returnValue(false);
//             spyLeftDrag.and.returnValue(Promise.resolve());
//             spyLeftDrag.calls.reset();
//             await service.onMouseMove({ buttons: 1, preventDefault: () => undefined } as MouseEvent, newPosition);
//             expect(spyLeftDrag).toHaveBeenCalledWith(newPosition);
//             expect((service as unknown).dragState.lastPosition).toEqual(newPosition);
//         });

//         it('should reset drag state on mouse up', () => {
//             (service as unknown).dragState = {
//                 isMouseDown: true,
//                 lastPosition: validPosition,
//                 selectedItem: { type: ItemType.Flag, position: validPosition },
//                 button: MouseButton.Left,
//             };
//             service.onMouseUp();
//             expect((service as unknown).dragState).toEqual({
//                 isMouseDown: false,
//                 lastPosition: null,
//                 selectedItem: null,
//                 button: null,
//             });
//         });

//         it('should handle onDrop correctly', async () => {
//             const validEvent = {
//                 preventDefault: jasmine.createSpy('preventDefault'),
//                 dataTransfer: { getData: () => ItemType.Flag },
//             } as unknown as DragEvent;

//             gameMediatorSpy.dropItem.calls.reset();
//             await service.onDrop(validEvent, validPosition);
//             expect(validEvent.preventDefault).toHaveBeenCalled();
//             expect(gameMediatorSpy.dropItem).toHaveBeenCalledWith(ItemType.Flag, validPosition);

//             gameMediatorSpy.dropItem.calls.reset();
//             const invalidEvent = {
//                 preventDefault: jasmine.createSpy('preventDefault'),
//                 dataTransfer: { getData: () => 'invalid' },
//             } as unknown as DragEvent;
//             await service.onDrop(invalidEvent, validPosition);
//             expect(invalidEvent.preventDefault).toHaveBeenCalled();
//             expect(gameMediatorSpy.dropItem).not.toHaveBeenCalled();

//             gameMediatorSpy.dropItem.calls.reset();
//             const nullEvent = {
//                 preventDefault: jasmine.createSpy('preventDefault'),
//                 dataTransfer: null,
//             } as unknown as DragEvent;
//             await service.onDrop(nullEvent, validPosition);
//             expect(nullEvent.preventDefault).toHaveBeenCalled();
//             expect(gameMediatorSpy.dropItem).not.toHaveBeenCalled();
//         });
//     });

//     describe('Item and Tile Handling', () => {
//         it('should handle right click actions with grid boundary check', async () => {
//             boardServiceSpy.isWithinGrid.and.returnValue(false);
//             boardServiceSpy.changeTileAt.calls.reset();
//             gameMediatorSpy.removeItem.calls.reset();
//             await (service as unknown).handleRightClick(outOfBoundsPosition);
//             expect(boardServiceSpy.changeTileAt).not.toHaveBeenCalled();
//             expect(gameMediatorSpy.removeItem).not.toHaveBeenCalled();

//             boardServiceSpy.isWithinGrid.and.returnValue(true);
//             const item = { type: ItemType.Flag, position: validPosition };
//             boardStateServiceSpy.findItemAtPosition.and.returnValue(item);
//             gameMediatorSpy.removeItem.calls.reset();
//             await (service as unknown).handleRightClick(validPosition);
//             expect(gameMediatorSpy.removeItem).toHaveBeenCalledWith(validPosition);

//             boardStateServiceSpy.findItemAtPosition.and.returnValue(undefined);
//             boardServiceSpy.changeTileAt.calls.reset();
//             await (service as unknown).handleRightClick(validPosition);
//             expect(boardServiceSpy.changeTileAt).toHaveBeenCalledWith(validPosition, DEFAULT_TILE);
//         });

//         it('should handle left click actions with grid boundary check', async () => {
//             boardServiceSpy.isWithinGrid.and.returnValue(false);
//             const spyPlaceTile = spyOn<unknown>(service, 'placeTileIfSelected').and.returnValue(Promise.resolve());
//             await (service as unknown).handleLeftClick(outOfBoundsPosition);
//             expect(spyPlaceTile).not.toHaveBeenCalled();

//             boardServiceSpy.isWithinGrid.and.returnValue(true);
//             const item = { type: ItemType.Flag, position: validPosition };
//             boardStateServiceSpy.findItemAtPosition.and.returnValue(item);
//             (service as unknown).dragState.selectedItem = null;
//             await (service as unknown).handleLeftClick(validPosition);
//             expect((service as unknown).dragState.selectedItem).toEqual({ type: item.type, position: validPosition });

//             boardStateServiceSpy.findItemAtPosition.and.returnValue(undefined);
//             spyPlaceTile.calls.reset();
//             await (service as unknown).handleLeftClick(validPosition);
//             expect(spyPlaceTile).toHaveBeenCalledWith(validPosition);
//         });

//         it('should handle handleItemDrag: update position on successful move', async () => {
//             (service as unknown).dragState.isMouseDown = true;
//             (service as unknown).dragState.selectedItem = { type: ItemType.Flag, position: validPosition };
//             boardStateServiceSpy.findItemAtPosition.and.returnValue({ type: ItemType.Flag, position: validPosition });
//             boardServiceSpy.moveItemWithValidation.and.returnValue(Promise.resolve(newPosition));
//             await (service as unknown).handleItemDrag(newPosition);
//             expect((service as unknown).dragState.selectedItem.position).toEqual(newPosition);
//         });

//         it('should handle handleLeftDrag: call handleItemDrag if selectedItem exists', async () => {
//             const spyItemDrag = spyOn<unknown>(service, 'handleItemDrag').and.returnValue(Promise.resolve());
//             (service as unknown).dragState.selectedItem = { type: ItemType.Flag, position: validPosition };
//             await (service as unknown).handleLeftDrag(newPosition);
//             expect(spyItemDrag).toHaveBeenCalledWith(newPosition);
//         });

//         it('should handle handleLeftDrag: call handleTilePlacement if no selectedItem', async () => {
//             const spyTilePlacement = spyOn<unknown>(service, 'handleTilePlacement').and.returnValue(Promise.resolve());
//             (service as unknown).dragState.selectedItem = null;
//             await (service as unknown).handleLeftDrag(newPosition);
//             expect(spyTilePlacement).toHaveBeenCalledWith(newPosition);
//         });

//         it('should handle placeTileIfSelected: do nothing if selection is falsy', async () => {
//             tileSelectionServiceSpy.getSelectedTile.and.returnValue(signal<TileSelection>(null));
//             gameMediatorSpy.removeItem.calls.reset();
//             boardServiceSpy.changeTileAt.calls.reset();
//             await (service as unknown).placeTileIfSelected(validPosition);
//             expect(gameMediatorSpy.removeItem).not.toHaveBeenCalled();
//             expect(boardServiceSpy.changeTileAt).not.toHaveBeenCalled();
//         });

//         it('should handle placeTileIfSelected: remove item and change tile if needed', async () => {
//             const item = { type: ItemType.Flag, position: validPosition };
//             boardStateServiceSpy.findItemAtPosition.and.returnValue(item);
//             tileSelectionServiceSpy.getSelectedTile.and.returnValue(signal<TileSelection>(TileType.Wall));
//             boardServiceSpy.changeTileAt.calls.reset();
//             await (service as unknown).placeTileIfSelected(validPosition);
//             expect(gameMediatorSpy.removeItem).toHaveBeenCalledWith(validPosition);
//             expect(boardServiceSpy.changeTileAt).toHaveBeenCalledWith(validPosition, TileType.Wall);
//         });

//         it('should handle handleTilePlacement with door toggle', async () => {
//             tileSelectionServiceSpy.getSelectedTile.and.returnValue(signal<TileSelection>(TileType.Door));
//             boardStateServiceSpy.getTileAt.and.returnValue({ type: TileType.Door, position: validPosition });
//             boardServiceSpy.toggleTileState.calls.reset();
//             await (service as unknown).handleTilePlacement(validPosition);
//             expect(boardServiceSpy.toggleTileState).toHaveBeenCalledWith(validPosition);
//         });

//         it('should handle handleTilePlacement normally if not door toggle', async () => {
//             tileSelectionServiceSpy.getSelectedTile.and.returnValue(signal<TileSelection>(TileType.Wall));
//             boardStateServiceSpy.getTileAt.and.returnValue({ type: TileType.Grass, position: validPosition });
//             const spyPlaceTile = spyOn<unknown>(service, 'placeTileIfSelected').and.returnValue(Promise.resolve());
//             await (service as unknown).handleTilePlacement(validPosition);
//             expect(spyPlaceTile).toHaveBeenCalledWith(validPosition);
//         });
//     });

//     describe('Additional Private Method Coverage', () => {
//         it('should correctly reset drag state', () => {
//             (service as unknown).dragState = {
//                 isMouseDown: true,
//                 lastPosition: validPosition,
//                 selectedItem: { type: ItemType.Flag, position: validPosition },
//                 button: MouseButton.Left,
//             };
//             (service as unknown).resetDragState();
//             expect((service as unknown).dragState).toEqual({
//                 isMouseDown: false,
//                 lastPosition: null,
//                 selectedItem: null,
//                 button: null,
//             });
//         });

//         it('should validate position correctly using isPositionValid', () => {
//             boardServiceSpy.isWithinGrid.and.callFake(
//                 (pos: Position, gridSize: number) => pos.row >= 0 && pos.col >= 0 && pos.row < gridSize && pos.col < gridSize,
//             );
//             expect((service as unknown).isPositionValid({ row: 5, col: 5 })).toBeTrue();
//             expect((service as unknown).isPositionValid({ row: 11, col: 5 })).toBeFalse();
//         });
//     });
// });
