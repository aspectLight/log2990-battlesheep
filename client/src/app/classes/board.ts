import { STATIC_ITEMS_BY_SIZE } from '@app/constants/edition-view.constant';
import { convertGameSizeToNumber } from '@app/util/game-size.util';
import { GameDto } from '@common/dto/game.dto';
import { GameMode, GameSize } from '@common/enums/game';
import { CanvasItem, CanvasTile, Position, TileType } from '@common/interfaces/map-grid.interface';

export interface BoardObserver {
    update(dirtyRegions: Set<Position>): void;
}

export class Board {
    private tiles: CanvasTile[][] = [];
    private items: CanvasItem[] = [];

    private dirtyRegions: Set<Position> = new Set();
    private observer?: BoardObserver;

    constructor(
        public game: GameDto,
        public cellSize: number,
    ) {
        const gridSize = convertGameSizeToNumber(this.game.mapSize);

        // eslint-disable-line no-unused-vars
        this.tiles = Array.from({ length: gridSize }, (_, rowIndex) =>
            Array.from({ length: gridSize }, (_, colIndex) => ({
                type: 'grass' as TileType,
                position: { row: rowIndex, col: colIndex },
            })),
        );

        this.items = [...this.game.map.items];

        this.initialRender();
    }

    addObserver(observer: BoardObserver): void {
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
        const col = Math.min(Math.floor(x / this.cellSize), convertGameSizeToNumber(this.game.mapSize) - 1);
        const row = Math.min(Math.floor(y / this.cellSize), convertGameSizeToNumber(this.game.mapSize) - 1);
        return { col, row };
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
        return this.game.mapSize;
    }

    verifyFlagRequirement(): boolean {
        if (this.game.mode !== GameMode.CAPTURE_THE_FLAG) {
            return true;
        }
        const flagCount = this.items.filter((item) => item.type === 'flag').length;
        return flagCount === 1;
    }

    verifySpawnPointRequirements(): boolean {
        const boardSize = this.game.mapSize;
        const requiredSpawnPointEntry = STATIC_ITEMS_BY_SIZE[boardSize]?.find((item) => item.type === 'spawnPoint');
        const expectedSpawnPointCount = requiredSpawnPointEntry ? requiredSpawnPointEntry.stock : 0;
        const currentSpawnPointCount = this.items.filter((item) => item.type === 'spawnPoint').length;
        return currentSpawnPointCount === expectedSpawnPointCount;
    }

    verifyMinimumItemsRequirements(): boolean {
        const boardSize = this.game.mapSize;

        const BOARD_10X10 = '10x10';
        const BOARD_15X15 = '15x15';
        const BOARD_20X20 = '20x20';

        const REQUIRED_ITEMS_10X10 = 2;
        const REQUIRED_ITEMS_15X15 = 4;
        const REQUIRED_ITEMS_20X20 = 6;

        let requiredItems = 0;

        if (boardSize === BOARD_10X10) {
            requiredItems = REQUIRED_ITEMS_10X10;
        } else if (boardSize === BOARD_15X15) {
            requiredItems = REQUIRED_ITEMS_15X15;
        } else if (boardSize === BOARD_20X20) {
            requiredItems = REQUIRED_ITEMS_20X20;
        }

        const filteredItems = this.items.filter((item) => item.type !== 'spawnPoint' && item.type !== 'flag');

        return filteredItems.length >= requiredItems;
    }

    verifyDoorRequirements(): boolean {
        const gridSizeNumber = convertGameSizeToNumber(this.game.mapSize);

        for (let row = 0; row < gridSizeNumber; row++) {
            for (let col = 0; col < gridSizeNumber; col++) {
                const tile = this.tiles[row][col];

                if (tile.type === 'closedDoor' || tile.type === 'openedDoor') {
                    let valid = false;

                    if (col > 0 && col < gridSizeNumber - 1) {
                        const leftTile = this.tiles[row][col - 1];
                        const rightTile = this.tiles[row][col + 1];
                        if (leftTile.type === 'wall' && rightTile.type === 'wall') {
                            valid = true;
                        }
                    }

                    if (!valid && row > 0 && row < gridSizeNumber - 1) {
                        const topTile = this.tiles[row - 1][col];
                        const bottomTile = this.tiles[row + 1][col];
                        if (topTile.type === 'wall' && bottomTile.type === 'wall') {
                            valid = true;
                        }
                    }

                    if (!valid) {
                        return false;
                    }
                }
            }
        }
        return true;
    }

    verifySurfaceRequirements(): boolean {
        const gridSizeNumber = convertGameSizeToNumber(this.game.mapSize);
        const totalTiles = gridSizeNumber * gridSizeNumber;
        let grassCount = 0;

        for (const row of this.tiles) {
            for (const tile of row) {
                if (tile.type === 'grass' || tile.type === 'ice' || tile.type === 'water') {
                    grassCount++;
                }
            }
        }

        const meetsRequirement = grassCount > totalTiles / 2;
        return meetsRequirement;
    }

    verifyAccessibility(): boolean {
        const gridSize = this.tiles.length;
        const accessibleTypes = new Set<TileType>(['grass', 'ice', 'water', 'closedDoor', 'openedDoor']);

        const visited: boolean[][] = Array.from({ length: gridSize }, () => Array(gridSize).fill(false));

        let startRow = -1;
        let startCol = -1;
        for (let row = 0; row < gridSize; row++) {
            for (let col = 0; col < gridSize; col++) {
                if (accessibleTypes.has(this.tiles[row][col].type)) {
                    startRow = row;
                    startCol = col;
                    break;
                }
            }
            if (startRow !== -1) break;
        }

        const queue: Position[] = [{ row: startRow, col: startCol }];
        visited[startRow][startCol] = true;

        const directions: Position[] = [
            { row: -1, col: 0 },
            { row: 1, col: 0 },
            { row: 0, col: -1 },
            { row: 0, col: 1 },
        ];

        while (queue.length > 0) {
            const pos = queue.shift();
            if (!pos) {
                continue;
            }
            for (const d of directions) {
                const newRow = pos.row + d.row;
                const newCol = pos.col + d.col;
                if (newRow >= 0 && newRow < gridSize && newCol >= 0 && newCol < gridSize) {
                    if (!visited[newRow][newCol] && accessibleTypes.has(this.tiles[newRow][newCol].type)) {
                        visited[newRow][newCol] = true;
                        queue.push({ row: newRow, col: newCol });
                    }
                }
            }
        }

        for (let row = 0; row < gridSize; row++) {
            for (let col = 0; col < gridSize; col++) {
                if (accessibleTypes.has(this.tiles[row][col].type) && !visited[row][col]) {
                    return false;
                }
            }
        }
        return true;
    }

    reset(): void {
        const gridSize = convertGameSizeToNumber(this.game.mapSize);
        const allPositions: Position[] = [];

        for (let row = 0; row < gridSize; row++) {
            for (let col = 0; col < gridSize; col++) {
                this.tiles[row][col].type = 'grass';
                allPositions.push({ row, col });
            }
        }

        this.items = [];

        this.markAreaDirty(allPositions);
    }
}
