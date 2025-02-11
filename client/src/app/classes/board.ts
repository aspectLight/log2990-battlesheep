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

    verifyDoorRequirements(): boolean {
        const gridSizeNumber = convertGameSizeToNumber(this.boardGrid.gridSize);
    
        // Loop through each item and verify door placement.
        for (const item of this.items) {
            if (item.type === 'door') {
                const { row, col } = item.position;
                let valid = false;
    
                if (col > 0 && col < gridSizeNumber - 1) {
                    const leftTile = this.tiles[row][col - 1];
                    const rightTile = this.tiles[row][col + 1];
                    const topTile = this.tiles[row - 1][col];
                    const bottomTile = this.tiles[row + 1][col];
                    if (leftTile.type === 'wall' && rightTile.type === 'wall' && topTile.type == 'grass' && bottomTile.type == 'grass') {
                        valid = true;
                    }
                }
    
                if (!valid && row > 0 && row < gridSizeNumber - 1) {
                    const topTile = this.tiles[row - 1][col];
                    const bottomTile = this.tiles[row + 1][col];
                    const leftTile = this.tiles[row][col - 1];
                    const rightTile = this.tiles[row][col + 1];
                    if (topTile.type === 'wall' && bottomTile.type === 'wall' && leftTile.type == 'grass' && rightTile.type == 'grass') {
                        valid = true;
                    }
                }
    
                if (!valid) {
                    console.error(
                        `Door at position (${row}, ${col}) is not between two wall tiles on the same axis.`
                    );
                    return false;
                }
            }
        }
        return true;
    }
    
    
    verifySurfaceRequirements(): boolean {
        const gridSizeNumber = convertGameSizeToNumber(this.boardGrid.gridSize);
        const totalTiles = gridSizeNumber * gridSizeNumber;
        let grassCount = 0;
    
        for (let row of this.tiles) {
            for (let tile of row) {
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
        const accessibleTypes = new Set<TileType>(['grass', 'ice', 'water']);
      
        // Create a 2D array to keep track of visited tiles.
        const visited: boolean[][] = Array.from({ length: gridSize }, () => Array(gridSize).fill(false));
      
        // Find a starting point: the first tile whose type is in accessibleTypes.
        let startRow = -1, startCol = -1;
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
      
        // If no accessible tile is found, then there's nothing to validate.
        if (startRow === -1) {
          return true;
        }
      
        // Use a BFS flood fill starting from the first accessible tile.
        interface Position {
          row: number;
          col: number;
        }
        const queue: Position[] = [{ row: startRow, col: startCol }];
        visited[startRow][startCol] = true;
      
        // Define the four possible neighbor directions (up, down, left, right)
        const directions: Position[] = [
          { row: -1, col: 0 },
          { row: 1, col: 0 },
          { row: 0, col: -1 },
          { row: 0, col: 1 }
        ];
      
        while (queue.length > 0) {
          const pos = queue.shift();
          if (!pos) {
            continue;
          }
          for (const d of directions) {
            const newRow = pos.row + d.row;
            const newCol = pos.col + d.col;
            // Check boundaries
            if (newRow >= 0 && newRow < gridSize && newCol >= 0 && newCol < gridSize) {
              // If the neighbor has not been visited and its type is accessible, mark it and add it to the queue.
              if (!visited[newRow][newCol] && accessibleTypes.has(this.tiles[newRow][newCol].type)) {
                visited[newRow][newCol] = true;
                queue.push({ row: newRow, col: newCol });
              }
            }
          }
        }
      
        // After the flood fill, check that every accessible tile was visited.
        for (let row = 0; row < gridSize; row++) {
          for (let col = 0; col < gridSize; col++) {
            if (accessibleTypes.has(this.tiles[row][col].type) && !visited[row][col]) {
              console.error(`Tile of type "${this.tiles[row][col].type}" at position (${row}, ${col}) is not accessible.`);
              return false;
            }
          }
        }
        return true;
      }

      reset(): void {
        const gridSize = convertGameSizeToNumber(this.boardGrid.gridSize);
        const allPositions: Position[] = [];
      
        // Loop through every tile and set its type to 'grass'
        for (let row = 0; row < gridSize; row++) {
          for (let col = 0; col < gridSize; col++) {
            this.tiles[row][col].type = 'grass';
            allPositions.push({ row, col });
          }
        }
      
        // Optionally clear all items from the board.
        this.items = [];
      
        // Mark all positions as dirty so that the observer is notified
        this.markAreaDirty(allPositions);
      }
      
      
      
    

}
