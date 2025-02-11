import { Board } from './board';
import { BoardGrid, CanvasItem, Position, TileType, CanvasTile } from '@app/constants/edition-view.constant';
import { convertGameSizeToNumber } from '@app/util/game-size.util';
import { GameSize } from '@common/enums/game/game-size.enum';
import { GameMode } from '../../../../common/enums/game/game-mode.enum';


describe('Board', () => {
    let board: Board;
    // let boardGrid: BoardGrid;
    let cellSize: number;
    let gridSizeNumber: number;

    beforeEach(() => {
        cellSize = 50;

        const tiles: CanvasTile[][] = Array.from({ length: gridSizeNumber }, (_, row) =>
            Array.from({ length: gridSizeNumber }, (_, col): CanvasTile => ({
              type: 'grass',  // default tile type
              position: { row, col }
            }))
          );
        const items: CanvasItem[] = [];

        // Now create the BoardGrid object using the proper properties.
        const boardGrid: BoardGrid = {
          size: GameSize['10x10'],
          tiles: tiles,
          items: items,
          mode: GameMode.CLASSIC,
        };


        // Determine the numerical grid size (for "10x10" this should be 10).
        gridSizeNumber = convertGameSizeToNumber(boardGrid.size);

        // Create a grid of tiles. Each tile is an object with a "type".
        // Here we assume "grass" is a valid TileType.
        boardGrid.tiles = Array.from({ length: gridSizeNumber }, (_, row) =>
            Array.from({ length: gridSizeNumber }, (_, col) => ({
                type: 'grass',
                position: { row, col },
            })),
        );

        // Initially, there are no items on the board.
        boardGrid.items = [];

        // Instantiate the Board.
        board = new Board(boardGrid, cellSize);
    });

    it('should initialize the board with tiles having correct positions and types', () => {
        for (let row = 0; row < gridSizeNumber; row++) {
            for (let col = 0; col < gridSizeNumber; col++) {
                const tile = board.getTileAt({ row, col });
                expect(tile).toBeTruthy();
                expect(tile.position).toEqual({ row, col });
                expect(tile.type).toEqual('grass');
            }
        }
    });

    it('should notify observer when markAreaDirty is called', () => {
        // Create a variable to capture the dirty regions passed to update.
        let capturedDirtyRegions: Set<Position> = new Set();

        // Create a spy object for the observer.
        const observer = jasmine.createSpyObj('observer', ['update']);
        // When update is called, capture a copy of the passed dirty regions.
        observer.update.and.callFake((dirtyRegions: Set<Position>) => {
            capturedDirtyRegions = new Set(dirtyRegions);
        });

        board.addObserver(observer);

        const testPosition: Position = { row: 2, col: 3 };
        board.markAreaDirty([testPosition]);

        expect(observer.update).toHaveBeenCalled();

        // Check that the captured dirty regions contains the test position.
        let found = false;
        capturedDirtyRegions.forEach((pos) => {
            if (pos.row === testPosition.row && pos.col === testPosition.col) {
                found = true;
            }
        });
        expect(found).toBeTrue();
    });

    it('getGridIndex should return the correct position based on coordinates', () => {
        // Given cellSize = 50:
        // For x = 75, col = Math.floor(75/50) = 1.
        // For y = 125, row = Math.floor(125/50) = 2.
        const pos = board.getGridIndex(75, 125);
        expect(pos).toEqual({ row: 2, col: 1 });
    });

    it('should add an item to the board and mark its area dirty', () => {
        const observer = jasmine.createSpyObj('observer', ['update']);
        board.addObserver(observer);

        const newItem: CanvasItem = { position: { row: 4, col: 4 }, type: 'potion' };
        board.addItemToBoard(newItem);

        // Verify that the item was added.
        const foundItem = board.findItemAtPosition({ row: 4, col: 4 });
        expect(foundItem).toEqual(newItem);
        // The observer should have been notified.
        expect(observer.update).toHaveBeenCalled();
    });

    it('should move an item and mark both the old and new positions as dirty', () => {
        let capturedDirtyRegions: Set<Position> = new Set();

        const observer = jasmine.createSpyObj('observer', ['update']);
        observer.update.and.callFake((dirtyRegions: Set<Position>) => {
            capturedDirtyRegions = new Set(dirtyRegions);
        });
        board.addObserver(observer);

        const item: CanvasItem = { position: { row: 3, col: 3 }, type: 'potion' };
        board.addItemToBoard(item);

        observer.update.calls.reset();

        const newPosition: Position = { row: 5, col: 5 };
        board.moveItem(item, newPosition);

        expect(item.position).toEqual(newPosition);
        expect(observer.update).toHaveBeenCalled();

        // Now check that both the old and new positions are present in the captured set.
        let oldFound = false;
        let newFound = false;
        capturedDirtyRegions.forEach((pos) => {
            if (pos.row === 3 && pos.col === 3) oldFound = true;
            if (pos.row === 5 && pos.col === 5) newFound = true;
        });
        expect(oldFound).toBeTrue();
        expect(newFound).toBeTrue();
    });

    it('should remove an item at a given position and notify observer', () => {
        const observer = jasmine.createSpyObj('observer', ['update']);
        board.addObserver(observer);

        const item: CanvasItem = { position: { row: 1, col: 1 }, type: 'potion' };
        board.addItemToBoard(item);

        // Clear any previous observer notifications.
        observer.update.calls.reset();

        board.removeItemAtPosition({ row: 1, col: 1 });
        const foundItem = board.findItemAtPosition({ row: 1, col: 1 });
        expect(foundItem).toBeUndefined();
        expect(observer.update).toHaveBeenCalled();
    });

    it('should change the tile type at a position and mark the area dirty', () => {
        const observer = jasmine.createSpyObj('observer', ['update']);
        board.addObserver(observer);

        const position: Position = { row: 0, col: 0 };
        board.changeTileAt(position, 'water' as TileType);

        const tile = board.getTileAt(position);
        expect(tile.type).toEqual('water');
        expect(observer.update).toHaveBeenCalled();
    });

    it('clearDirtyRegions should clear all dirty regions', () => {
        board.markAreaDirty([{ row: 0, col: 0 }]);
        board.clearDirtyRegions();
        expect((board as any).dirtyRegions.size).toBe(0);
    });

    // it('getBoardSize should return the board grid size', () => {
    //     expect(board.getBoardSize()).toEqual(boardGrid.size);
    // });

    it('should do nothing if item is null', () => {
        spyOn(board, 'markAreaDirty');

        board.moveItem(null as unknown as CanvasItem, { row: 0, col: 0 });

        expect(board.markAreaDirty).not.toHaveBeenCalled();
    });
});
