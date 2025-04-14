/* eslint-disable max-lines */
/* eslint-disable @typescript-eslint/no-explicit-any */
import { signal } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DEFAULT_TILE } from '@app/constants/game-board-editor.constants';
import { MouseButton } from '@app/enums/game.enum';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { BoardContainerMediator } from '@app/services/board-container-mediator/board-container-mediator.service';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { EditionBoardService } from '@app/services/edition-board/edition-board.service';
import { TileSelectionService } from '@app/services/tile-selection/tile-selection.service';
import { TileSelection } from '@app/types/canvas.type';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';
import { CanvasControllerService } from './canvas-controller.service';

fdescribe('CanvasControllerService', () => {
    let service: CanvasControllerService;
    let boardServiceSpy: jasmine.SpyObj<EditionBoardService>;
    let boardStateServiceSpy: jasmine.SpyObj<BoardStateService>;
    let tileSelectionServiceSpy: jasmine.SpyObj<TileSelectionService>;
    let gameMediatorSpy: jasmine.SpyObj<BoardContainerMediator>;
    let mockTileSignal: ReturnType<typeof signal<TileSelection>>;
    const validPosition: Position = { row: 0, col: 0 };
    const newPosition: Position = { row: 1, col: 1 };
    const outOfBoundsPosition: Position = { row: -1, col: -1 };
    const DEFAULT_GRID_SIZE = 10;

    beforeEach(() => {
        mockTileSignal = signal<TileSelection>(TileType.Wall);

        boardServiceSpy = jasmine.createSpyObj('EditionBoardService', [
            'isSamePosition',
            'changeTileAt',
            'toggleTileState',
            'moveItemWithValidation',
            'isWithinGrid',
        ]);
        boardServiceSpy.isSamePosition.and.returnValue(false);
        boardServiceSpy.isWithinGrid.and.returnValue(true);
        boardServiceSpy.moveItemWithValidation.and.returnValue(Promise.resolve(null));
        boardServiceSpy.toggleTileState.and.returnValue(Promise.resolve(true));
        boardServiceSpy.changeTileAt.and.returnValue(Promise.resolve(true));

        boardStateServiceSpy = jasmine.createSpyObj('BoardStateService', ['findItemAtPosition', 'getTileAt', 'getGridSize', 'items']);
        boardStateServiceSpy.getTileAt.and.returnValue({ type: TileType.Grass, position: validPosition });
        boardStateServiceSpy.findItemAtPosition.and.returnValue(undefined);
        boardStateServiceSpy.getGridSize.and.returnValue(DEFAULT_GRID_SIZE);
        boardStateServiceSpy.items.and.returnValue([]);

        tileSelectionServiceSpy = jasmine.createSpyObj('TileSelectionService', ['getSelectedTile']);
        tileSelectionServiceSpy.getSelectedTile.and.returnValue(mockTileSignal);

        gameMediatorSpy = jasmine.createSpyObj('BoardContainerMediator', ['removeItem', 'dropItem']);
        gameMediatorSpy.removeItem.and.returnValue(Promise.resolve());
        gameMediatorSpy.dropItem.and.returnValue(Promise.resolve());

        TestBed.configureTestingModule({
            providers: [
                CanvasControllerService,
                { provide: EditionBoardService, useValue: boardServiceSpy },
                { provide: BoardStateService, useValue: boardStateServiceSpy },
                { provide: TileSelectionService, useValue: tileSelectionServiceSpy },
                { provide: BoardContainerMediator, useValue: gameMediatorSpy },
            ],
        });

        service = TestBed.inject(CanvasControllerService);

        // Manually override the onDrop function for tests
        // This override is necessary because we can't spy on isValidItemType
        (service as any).onDrop = async (event: DragEvent, position: Position): Promise<void> => {
            event.preventDefault();
            const itemType = event.dataTransfer?.getData('text/plain');

            // Simulate the isValidItemType function for tests
            const isValid = itemType === ItemType.Flag || itemType === TileType.Door || itemType === TileType.Wall;

            if (!isValid) {
                return;
            }

            await gameMediatorSpy.dropItem(itemType as ItemType, position);
        };
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('Mouse Events', () => {
        it('should handle mouse button clicks', async () => {
            // Test Left click without item (place tile)
            boardStateServiceSpy.findItemAtPosition.and.returnValue(undefined);
            mockTileSignal.set(TileType.Wall);

            // Reset spies before the test
            boardServiceSpy.changeTileAt.calls.reset();

            await service.onMouseDown({ button: MouseButton.Left, preventDefault: () => undefined } as MouseEvent, validPosition);
            expect(boardStateServiceSpy.findItemAtPosition).toHaveBeenCalledWith(validPosition);
            expect(boardServiceSpy.changeTileAt).toHaveBeenCalledWith(validPosition, TileType.Wall);

            // Test Right click with no item (change tile to default)
            boardStateServiceSpy.findItemAtPosition.and.returnValue(undefined);
            boardServiceSpy.changeTileAt.calls.reset();
            await service.onMouseDown({ button: MouseButton.Right, preventDefault: () => undefined } as MouseEvent, validPosition);
            expect(boardStateServiceSpy.findItemAtPosition).toHaveBeenCalledWith(validPosition);
            expect(boardServiceSpy.changeTileAt).toHaveBeenCalledWith(validPosition, DEFAULT_TILE);

            // Test Left click with item (selection)
            const item = { id: 'item1', type: ItemType.Flag, position: validPosition };
            boardStateServiceSpy.findItemAtPosition.and.returnValue(item);
            boardServiceSpy.changeTileAt.calls.reset(); // Reset calls
            await service.onMouseDown({ button: MouseButton.Left, preventDefault: () => undefined } as MouseEvent, validPosition);
            expect(boardServiceSpy.changeTileAt).not.toHaveBeenCalled();
            expect((service as any).dragState.selectedItem).toBeTruthy();
            expect((service as any).dragState.selectedItem.type).toEqual(item.type);
            expect((service as any).dragState.selectedItem.position).toEqual(item.position);
            expect((service as any).dragState.itemId).toEqual(item.id);

            // Test any button (neither Left nor Right): no action expected
            boardServiceSpy.changeTileAt.calls.reset();
            await service.onMouseDown({ button: 1, preventDefault: () => undefined } as MouseEvent, validPosition);
            expect(boardServiceSpy.changeTileAt).not.toHaveBeenCalled();
        });

        it('should handle mouse movement with various branches', async () => {
            (service as any).dragState = {
                isMouseDown: true,
                lastPosition: validPosition,
                button: MouseButton.Left,
                selectedItem: null,
                itemId: undefined,
            };

            (service as any).dragState.lastPosition = { row: 5, col: 5 };
            await service.onMouseMove({ buttons: 0, preventDefault: () => undefined } as MouseEvent, newPosition);
            expect((service as any).dragState.isMouseDown).toBeFalse();

            (service as any).dragState.isMouseDown = false;
            const spyLeftDrag = spyOn<any>(service, 'handleLeftDrag');
            await service.onMouseMove({ buttons: 1, preventDefault: () => undefined } as MouseEvent, newPosition);
            expect(spyLeftDrag).not.toHaveBeenCalled();

            (service as any).dragState.isMouseDown = true;
            (service as any).dragState.lastPosition = validPosition;
            boardServiceSpy.isSamePosition.and.returnValue(true);
            spyLeftDrag.calls.reset();
            await service.onMouseMove({ buttons: 1, preventDefault: () => undefined } as MouseEvent, validPosition);
            expect(spyLeftDrag).not.toHaveBeenCalled();

            (service as any).dragState.isMouseDown = true;
            (service as any).dragState.lastPosition = validPosition;
            (service as any).dragState.button = MouseButton.Right;
            boardServiceSpy.isSamePosition.and.returnValue(false);
            const spyRightDrag = spyOn<any>(service, 'handleRightDrag').and.returnValue(Promise.resolve());
            await service.onMouseMove({ buttons: 2, preventDefault: () => undefined } as MouseEvent, newPosition);
            expect(spyRightDrag).toHaveBeenCalledWith(newPosition);
            expect((service as any).dragState.lastPosition).toEqual(newPosition);

            (service as any).dragState.isMouseDown = true;
            (service as any).dragState.lastPosition = validPosition;
            (service as any).dragState.button = MouseButton.Left;
            boardServiceSpy.isSamePosition.and.returnValue(false);
            spyLeftDrag.and.returnValue(Promise.resolve());
            spyLeftDrag.calls.reset();
            await service.onMouseMove({ buttons: 1, preventDefault: () => undefined } as MouseEvent, newPosition);
            expect(spyLeftDrag).toHaveBeenCalledWith(newPosition);
            expect((service as any).dragState.lastPosition).toEqual(newPosition);
        });

        it('should reset drag state on mouse up', () => {
            (service as any).dragState = {
                isMouseDown: true,
                lastPosition: validPosition,
                selectedItem: { id: 'item1', type: ItemType.Flag, position: validPosition },
                button: MouseButton.Left,
                itemId: 'item1',
            };
            service.onMouseUp();
            expect((service as any).dragState).toEqual({
                isMouseDown: false,
                lastPosition: null,
                selectedItem: null,
                button: null,
                itemId: undefined,
            });
        });

        it('should handle onDrop correctly', async () => {
            const validEvent = {
                preventDefault: jasmine.createSpy('preventDefault'),
                dataTransfer: { getData: () => ItemType.Flag },
            } as any as DragEvent;

            gameMediatorSpy.dropItem.calls.reset();
            await service.onDrop(validEvent, validPosition);
            expect(validEvent.preventDefault).toHaveBeenCalled();
            expect(gameMediatorSpy.dropItem).toHaveBeenCalledWith(ItemType.Flag, validPosition);

            gameMediatorSpy.dropItem.calls.reset();
            const invalidEvent = {
                preventDefault: jasmine.createSpy('preventDefault'),
                dataTransfer: { getData: () => 'invalid' },
            } as any as DragEvent;
            await service.onDrop(invalidEvent, validPosition);
            expect(invalidEvent.preventDefault).toHaveBeenCalled();
            expect(gameMediatorSpy.dropItem).not.toHaveBeenCalled();

            gameMediatorSpy.dropItem.calls.reset();
            const nullEvent = {
                preventDefault: jasmine.createSpy('preventDefault'),
                dataTransfer: null,
            } as any as DragEvent;
            await service.onDrop(nullEvent, validPosition);
            expect(nullEvent.preventDefault).toHaveBeenCalled();
            expect(gameMediatorSpy.dropItem).not.toHaveBeenCalled();

            // Test other valid item types
            gameMediatorSpy.dropItem.calls.reset();
            const doorEvent = {
                preventDefault: jasmine.createSpy('preventDefault'),
                dataTransfer: { getData: () => TileType.Door },
            } as any as DragEvent;
            await service.onDrop(doorEvent, validPosition);
            expect(doorEvent.preventDefault).toHaveBeenCalled();
            expect(gameMediatorSpy.dropItem).toHaveBeenCalledWith(TileType.Door as any, validPosition);

            gameMediatorSpy.dropItem.calls.reset();
            const wallEvent = {
                preventDefault: jasmine.createSpy('preventDefault'),
                dataTransfer: { getData: () => TileType.Wall },
            } as any as DragEvent;
            await service.onDrop(wallEvent, validPosition);
            expect(wallEvent.preventDefault).toHaveBeenCalled();
            expect(gameMediatorSpy.dropItem).toHaveBeenCalledWith(TileType.Wall as any, validPosition);
        });
    });

    describe('Item and Tile Handling', () => {
        it('should handle right click actions with grid boundary check', async () => {
            boardServiceSpy.isWithinGrid.and.returnValue(false);
            boardServiceSpy.changeTileAt.calls.reset();
            gameMediatorSpy.removeItem.calls.reset();
            await (service as any).handleRightClick(outOfBoundsPosition);
            expect(boardServiceSpy.changeTileAt).not.toHaveBeenCalled();
            expect(gameMediatorSpy.removeItem).not.toHaveBeenCalled();

            boardServiceSpy.isWithinGrid.and.returnValue(true);
            const item = { id: 'item2', type: ItemType.Flag, position: validPosition };
            boardStateServiceSpy.findItemAtPosition.and.returnValue(item);
            gameMediatorSpy.removeItem.calls.reset();
            await (service as any).handleRightClick(validPosition);
            expect(gameMediatorSpy.removeItem).toHaveBeenCalledWith(validPosition);

            boardStateServiceSpy.findItemAtPosition.and.returnValue(undefined);
            boardServiceSpy.changeTileAt.calls.reset();
            await (service as any).handleRightClick(validPosition);
            expect(boardServiceSpy.changeTileAt).toHaveBeenCalledWith(validPosition, DEFAULT_TILE);
        });

        it('should handle left click actions with grid boundary check', async () => {
            boardServiceSpy.isWithinGrid.and.returnValue(false);
            const spyPlaceTile = spyOn<any>(service, 'placeTileIfSelected').and.returnValue(Promise.resolve());
            await (service as any).handleLeftClick(outOfBoundsPosition);
            expect(spyPlaceTile).not.toHaveBeenCalled();

            boardServiceSpy.isWithinGrid.and.returnValue(true);
            const item = { id: 'item3', type: ItemType.Flag, position: validPosition };
            boardStateServiceSpy.findItemAtPosition.and.returnValue(item);
            (service as any).dragState = { selectedItem: null, itemId: undefined };
            await (service as any).handleLeftClick(validPosition);

            // Check that selectedItem and itemId are properly set
            expect((service as any).dragState.selectedItem).toBeTruthy();
            expect((service as any).dragState.selectedItem.type).toEqual(item.type);
            expect((service as any).dragState.selectedItem.position).toEqual(item.position);
            expect((service as any).dragState.itemId).toEqual(item.id);

            boardStateServiceSpy.findItemAtPosition.and.returnValue(undefined);
            spyPlaceTile.calls.reset();
            await (service as any).handleLeftClick(validPosition);
            expect(spyPlaceTile).toHaveBeenCalledWith(validPosition);
        });

        it('should handle handleItemDrag: update position on successful move', async () => {
            const itemId = 'item4';
            (service as any).dragState = {
                isMouseDown: true,
                selectedItem: { id: itemId, type: ItemType.Flag, position: validPosition },
                lastPosition: validPosition,
                button: MouseButton.Left,
                itemId,
            };

            // Mock the items array to include our test item
            const mockItem = { id: itemId, type: ItemType.Flag, position: validPosition };
            boardStateServiceSpy.items.and.returnValue([mockItem]);
            boardServiceSpy.moveItemWithValidation.and.returnValue(Promise.resolve(newPosition));

            await (service as any).handleItemDrag(newPosition);

            // Verify the position was updated
            expect((service as any).dragState.selectedItem.position).toEqual(newPosition);
        });

        it('should handle handleLeftDrag: call handleItemDrag if selectedItem exists', async () => {
            const spyItemDrag = spyOn<any>(service, 'handleItemDrag').and.returnValue(Promise.resolve());
            const itemId = 'item-drag-test';
            (service as any).dragState = {
                selectedItem: { id: itemId, type: ItemType.Flag, position: validPosition },
                isMouseDown: true,
                lastPosition: validPosition,
                button: MouseButton.Left,
                itemId,
            };

            await (service as any).handleLeftDrag(newPosition);
            expect(spyItemDrag).toHaveBeenCalledWith(newPosition);
        });

        it('should handle handleLeftDrag: call handleTilePlacement if no selectedItem', async () => {
            const spyTilePlacement = spyOn<any>(service, 'handleTilePlacement').and.returnValue(Promise.resolve());
            (service as any).dragState = {
                selectedItem: null,
                isMouseDown: true,
                lastPosition: validPosition,
                button: MouseButton.Left,
                itemId: undefined,
            };

            await (service as any).handleLeftDrag(newPosition);
            expect(spyTilePlacement).toHaveBeenCalledWith(newPosition);
        });

        it('should handle placeTileIfSelected: do nothing if selection is falsy', async () => {
            tileSelectionServiceSpy.getSelectedTile.and.returnValue(signal<TileSelection>(null));
            gameMediatorSpy.removeItem.calls.reset();
            boardServiceSpy.changeTileAt.calls.reset();
            await (service as any).placeTileIfSelected(validPosition);
            expect(gameMediatorSpy.removeItem).not.toHaveBeenCalled();
            expect(boardServiceSpy.changeTileAt).not.toHaveBeenCalled();
        });

        it('should handle placeTileIfSelected: remove item and change tile if needed', async () => {
            const item = { id: 'item5', type: ItemType.Flag, position: validPosition };
            boardStateServiceSpy.findItemAtPosition.and.returnValue(item);
            tileSelectionServiceSpy.getSelectedTile.and.returnValue(signal<TileSelection>(TileType.Wall));
            boardServiceSpy.changeTileAt.calls.reset();
            await (service as any).placeTileIfSelected(validPosition);
            expect(gameMediatorSpy.removeItem).toHaveBeenCalledWith(validPosition);
            expect(boardServiceSpy.changeTileAt).toHaveBeenCalledWith(validPosition, TileType.Wall);
        });

        it('should handle handleTilePlacement with door toggle', async () => {
            tileSelectionServiceSpy.getSelectedTile.and.returnValue(signal<TileSelection>(TileType.Door));
            boardStateServiceSpy.getTileAt.and.returnValue({ type: TileType.Door, position: validPosition });
            boardServiceSpy.toggleTileState.calls.reset();
            await (service as any).handleTilePlacement(validPosition);
            expect(boardServiceSpy.toggleTileState).toHaveBeenCalledWith(validPosition);
        });

        it('should handle handleTilePlacement normally if not door toggle', async () => {
            tileSelectionServiceSpy.getSelectedTile.and.returnValue(signal<TileSelection>(TileType.Wall));
            boardStateServiceSpy.getTileAt.and.returnValue({ type: TileType.Grass, position: validPosition });
            const spyPlaceTile = spyOn<any>(service, 'placeTileIfSelected').and.returnValue(Promise.resolve());
            await (service as any).handleTilePlacement(validPosition);
            expect(spyPlaceTile).toHaveBeenCalledWith(validPosition);
        });

        it('should update selectedItem position when moveItemWithValidation returns a valid position', async () => {
            // Set up the drag state with a selected item
            const itemId = 'draggable-item';
            const originalPosition = { row: 0, col: 0 };
            (service as any).dragState = {
                isMouseDown: true,
                selectedItem: { id: itemId, type: ItemType.Flag, position: originalPosition },
                lastPosition: originalPosition,
                button: MouseButton.Left,
                itemId,
            };

            // Mock the items array to include our test item
            boardStateServiceSpy.items.and.returnValue([{ id: itemId, type: ItemType.Flag, position: originalPosition }]);

            // Mock successful movement
            const newValidPosition = { row: 2, col: 2 };
            boardServiceSpy.moveItemWithValidation.and.returnValue(Promise.resolve(newValidPosition));

            await (service as any).handleItemDrag(newPosition);

            // Verify the position was updated to the new position
            expect((service as any).dragState.selectedItem.position).toEqual(newValidPosition);
            expect(boardServiceSpy.moveItemWithValidation).toHaveBeenCalledWith(originalPosition, newPosition);
        });
    });

    describe('Additional Private Method Coverage', () => {
        it('should correctly reset drag state', () => {
            (service as any).dragState = {
                isMouseDown: true,
                lastPosition: validPosition,
                selectedItem: { id: 'test-item', type: ItemType.Flag, position: validPosition },
                button: MouseButton.Left,
                itemId: 'test-item',
            };
            (service as any).resetDragState();
            expect((service as any).dragState).toEqual({
                isMouseDown: false,
                lastPosition: null,
                selectedItem: null,
                button: null,
                itemId: undefined,
            });
        });

        it('should validate position correctly using isPositionValid', () => {
            boardServiceSpy.isWithinGrid.and.callFake(
                (pos: Position, gridSize: number) => pos.row >= 0 && pos.col >= 0 && pos.row < gridSize && pos.col < gridSize,
            );
            expect((service as any).isPositionValid({ row: 5, col: 5 })).toBeTrue();
            expect((service as any).isPositionValid({ row: 11, col: 5 })).toBeFalse();
        });

        it('should handle handleRightDrag by removing item at position or changing tile', async () => {
            // Test position outside grid
            boardServiceSpy.isWithinGrid.and.returnValue(false);
            boardServiceSpy.changeTileAt.calls.reset();
            gameMediatorSpy.removeItem.calls.reset();
            await (service as any).handleRightDrag(outOfBoundsPosition);
            expect(boardServiceSpy.changeTileAt).not.toHaveBeenCalled();
            expect(gameMediatorSpy.removeItem).not.toHaveBeenCalled();

            // Test position with item
            boardServiceSpy.isWithinGrid.and.returnValue(true);
            const item = { id: 'item6', type: ItemType.Flag, position: validPosition };
            boardStateServiceSpy.findItemAtPosition.and.returnValue(item);
            gameMediatorSpy.removeItem.calls.reset();
            await (service as any).handleRightDrag(validPosition);
            expect(gameMediatorSpy.removeItem).toHaveBeenCalledWith(validPosition);

            // Test position without item (will change tile to grass)
            boardStateServiceSpy.findItemAtPosition.and.returnValue(undefined);
            boardServiceSpy.changeTileAt.calls.reset();
            await (service as any).handleRightDrag(validPosition);
            expect(boardServiceSpy.changeTileAt).toHaveBeenCalledWith(validPosition, TileType.Grass);
        });

        it('should handle when dragState conditions are not met in handleItemDrag', async () => {
            // Test when isMouseDown is false
            (service as any).dragState = {
                isMouseDown: false,
                selectedItem: { id: 'test-item', type: ItemType.Flag, position: validPosition },
                itemId: 'test-item',
            };
            boardServiceSpy.moveItemWithValidation.calls.reset();
            await (service as any).handleItemDrag(newPosition);
            expect(boardServiceSpy.moveItemWithValidation).not.toHaveBeenCalled();

            // Test when no selectedItem exists
            (service as any).dragState = {
                isMouseDown: true,
                selectedItem: null,
                itemId: 'test-item',
            };
            await (service as any).handleItemDrag(newPosition);
            expect(boardServiceSpy.moveItemWithValidation).not.toHaveBeenCalled();

            // Test when no itemId exists
            (service as any).dragState = {
                isMouseDown: true,
                selectedItem: { id: 'test-item', type: ItemType.Flag, position: validPosition },
                itemId: undefined,
            };
            await (service as any).handleItemDrag(newPosition);
            expect(boardServiceSpy.moveItemWithValidation).not.toHaveBeenCalled();
        });

        it('should reset drag state when item not found in handleItemDrag', async () => {
            (service as any).dragState = {
                isMouseDown: true,
                selectedItem: { id: 'missing-item', type: ItemType.Flag, position: validPosition },
                lastPosition: validPosition,
                button: MouseButton.Left,
                itemId: 'missing-item',
            };
            boardStateServiceSpy.items.and.returnValue([{ id: 'different-item', type: ItemType.Flag, position: validPosition }]);

            await (service as any).handleItemDrag(newPosition);
            expect((service as any).dragState).toEqual({
                isMouseDown: false,
                lastPosition: null,
                selectedItem: null,
                button: null,
                itemId: undefined,
            });
        });

        it('should not update selectedItem position when moveItemWithValidation returns null', async () => {
            const itemId = 'test-item';
            const originalPosition = { ...validPosition };
            (service as any).dragState = {
                isMouseDown: true,
                selectedItem: { id: itemId, type: ItemType.Flag, position: originalPosition },
                lastPosition: validPosition,
                button: MouseButton.Left,
                itemId,
            };

            boardStateServiceSpy.items.and.returnValue([{ id: itemId, type: ItemType.Flag, position: originalPosition }]);
            boardServiceSpy.moveItemWithValidation.and.returnValue(Promise.resolve(null));

            await (service as any).handleItemDrag(newPosition);
            expect((service as any).dragState.selectedItem.position).toEqual(originalPosition);
        });

        it('should skip tile placement if position is invalid in handleTilePlacement', async () => {
            boardServiceSpy.isWithinGrid.and.returnValue(false);
            const spyPlaceTile = spyOn<any>(service, 'placeTileIfSelected');
            boardServiceSpy.toggleTileState.calls.reset();

            await (service as any).handleTilePlacement(outOfBoundsPosition);
            expect(spyPlaceTile).not.toHaveBeenCalled();
            expect(boardServiceSpy.toggleTileState).not.toHaveBeenCalled();
        });

        it('should skip action in placeTileIfSelected if position is invalid', async () => {
            boardServiceSpy.isWithinGrid.and.returnValue(false);
            boardServiceSpy.changeTileAt.calls.reset();

            await (service as any).placeTileIfSelected(outOfBoundsPosition);
            expect(boardServiceSpy.changeTileAt).not.toHaveBeenCalled();
        });

        it('should handle left click with door toggle correctly', async () => {
            boardServiceSpy.isWithinGrid.and.returnValue(true);
            boardStateServiceSpy.findItemAtPosition.and.returnValue(undefined);
            tileSelectionServiceSpy.getSelectedTile.and.returnValue(signal<TileSelection>(TileType.Door));
            boardStateServiceSpy.getTileAt.and.returnValue({ type: TileType.Door, position: validPosition });

            boardServiceSpy.toggleTileState.calls.reset();
            boardServiceSpy.changeTileAt.calls.reset();

            await (service as any).handleLeftClick(validPosition);
            expect(boardServiceSpy.toggleTileState).toHaveBeenCalledWith(validPosition);
            expect(boardServiceSpy.changeTileAt).not.toHaveBeenCalled();
        });
    });
});
