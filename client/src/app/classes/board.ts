import { BoardGrid, CanvasItem, CanvasTile, Position, TileType } from '@app/constants/edition-view.constant';
import { convertGameSizeToNumber } from '@app/util/game-size.util';
import { GameSize } from '@common/enums/game/game-size.enum';

export class Board {
    private tiles: CanvasTile[][] = [];
    private items: CanvasItem[] = [];
    private dirtyRegions: Set<Position> = new Set();
    private observer: any;

    constructor(
        public boardGrid: BoardGrid,
        public cellSize: number,
    ) {
        const gridSize = convertGameSizeToNumber(this.boardGrid.gridSize);

        this.tiles = Array.from({ length: gridSize }, (_, row) =>
            Array.from({ length: gridSize }, (_, col) => ({
                type: this.boardGrid.tiles[row][col].type,
                position: { row, col },
            })),
        );

        this.items = [...this.boardGrid.items];

        this.initialRender();
    }

    addObserver(observer: any): void {
        this.observer = observer;
    }

    initialRender(): void {
        const allPositions: Position[] = this.tiles.reduce((acc, row) => {
            acc.push(...row.map((tile) => tile.position));
            return acc;
        }, [] as Position[]);
        this.markAreaDirty(allPositions);
    }

    notifyObserver(): void {
        if (this.observer) {
            this.observer.update(this.dirtyRegions);
            this.clearDirtyRegions();
        }
    }

    getGridIndex(x: number, y: number): Position {
        const col = Math.min(Math.floor(x / this.cellSize), convertGameSizeToNumber(this.boardGrid.gridSize) - 1);
        const row = Math.min(Math.floor(y / this.cellSize), convertGameSizeToNumber(this.boardGrid.gridSize) - 1);
        return { col: col, row: row };
    }

    addItemToBoard(item: CanvasItem): void {
        this.items.push(item);
        this.markAreaDirty([item.position]);
    }

    moveItem(item: CanvasItem, newPosition: Position): void {
        if (!item) return;
        const oldPosition = { ...item.position };
        item.position = newPosition;
        this.markAreaDirty([oldPosition, newPosition]);
    }

    removeItemAtPosition(position: Position): void {
        const itemIndex = this.items.findIndex((item) => item.position.row === position.row && item.position.col === position.col);

        if (itemIndex !== -1) {
            this.items.splice(itemIndex, 1);
            this.markAreaDirty([position]);
            this.notifyObserver();
        }
    }

    getTileAt(position: Position): CanvasTile {
        return this.tiles[position.row][position.col];
    }

    changeTileAt(position: Position, newBackgroundType: TileType): void {
        const tile = this.getTileAt(position);
        tile.type = newBackgroundType;
        this.markAreaDirty([position]);
    }

    findItemAtPosition(position: Position): CanvasItem | undefined {
        return this.items.find((item) => item.position.row === position.row && item.position.col === position.col);
    }

    markAreaDirty(positions: Position[]): void {
        positions.forEach((position) => {
            this.dirtyRegions.add(position);
        });

        this.notifyObserver();
    }

    clearDirtyRegions(): void {
        this.dirtyRegions.clear();
    }

    getBoardSize(): GameSize {
        return this.boardGrid.gridSize;
    }
}
