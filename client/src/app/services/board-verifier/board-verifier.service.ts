import { Injectable } from '@angular/core';
import { BOARD_SIZES, SPAWN_POINTS_REQUIREMENTS_BY_SIZE, TILE_PROPERTIES } from '@app/constants/game-board-editor.constants';
import { isDoor, isOpenDoor } from '@app/guards/door.guard';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { CanvasItem } from '@app/interfaces/game/item.interface';
import { CanvasTile } from '@app/interfaces/game/terrain.interface';

import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';

@Injectable({
    providedIn: 'root',
})
export class BoardVerifierService {
    verifyFlagRequirement(items: CanvasItem[], gameMode: GameMode): boolean {
        return gameMode !== GameMode.CaptureTheFlag ? true : items.filter((item) => item.type === ItemType.Flag).length === 1;
    }

    verifySpawnPointRequirements(items: CanvasItem[], mapSize: GameSize): boolean {
        const requiredSpawnPointEntry = SPAWN_POINTS_REQUIREMENTS_BY_SIZE[mapSize]?.find((item) => item.type === ItemType.SpawnPoint);
        const expectedCount = requiredSpawnPointEntry?.stock ?? 0;
        return items.filter((item) => item.type === ItemType.SpawnPoint).length === expectedCount;
    }

    verifyMinimumItemsRequirements(items: CanvasItem[], mapSize: GameSize): boolean {
        const sizeRequirements = BOARD_SIZES[mapSize];
        if (!sizeRequirements) return false;

        const filteredItems = items.filter((item) => item.type !== ItemType.SpawnPoint && item.type !== ItemType.Flag);
        return filteredItems.length === sizeRequirements.requiredItems;
    }

    verifyDoorRequirements(tiles: CanvasTile[][]): boolean {
        return tiles.every((row, r) => row.every((tile, c) => !isDoor(tile) || this.isDoorValid(tiles, r, c)));
    }

    verifySurfaceRequirements(tiles: CanvasTile[][]): boolean {
        const totalTiles = tiles.length * tiles[0].length;
        let surfaceCount = 0;

        for (const row of tiles) {
            for (const tile of row) {
                if (this.isSurfaceTile(tile)) {
                    surfaceCount++;
                }
            }
        }

        return surfaceCount > totalTiles / 2;
    }

    verifyAccessibility(tiles: CanvasTile[][]): boolean {
        const gridSize = tiles.length;
        const visited = Array.from({ length: gridSize }, () => Array(gridSize).fill(false));
        const accessibleTile = this.findFirstAccessibleTile(tiles);

        if (!accessibleTile) return true;

        visited[accessibleTile.row][accessibleTile.col] = true;
        this.exploreFromPosition(tiles, accessibleTile, visited);

        for (let r = 0; r < gridSize; r++) {
            for (let c = 0; c < gridSize; c++) {
                const isUnreachableAccessibleTile = this.isAccessibleTile(tiles[r][c]) && !visited[r][c];
                if (isUnreachableAccessibleTile) return false;
            }
        }

        return true;
    }

    private findFirstAccessibleTile(tiles: CanvasTile[][]): Position | null {
        for (let r = 0; r < tiles.length; r++) {
            for (let c = 0; c < tiles.length; c++) {
                const tile = tiles[r][c];
                if (this.isAccessibleTile(tile)) return { row: r, col: c };
            }
        }
        return null;
    }

    private isDoorValid(tiles: CanvasTile[][], row: number, col: number): boolean {
        const gridSize = tiles.length;
        const tile = tiles[row][col];

        const hasValidHorizontalPosition = col > 0 && col < gridSize - 1;
        const hasValidVerticalPosition = row > 0 && row < gridSize - 1;

        const hasHorizontalWalls =
            hasValidHorizontalPosition && tiles[row][col - 1].type === TileType.Wall && tiles[row][col + 1].type === TileType.Wall;

        const hasVerticalWalls = hasValidVerticalPosition && tiles[row - 1][col].type === TileType.Wall && tiles[row + 1][col].type === TileType.Wall;

        return !isDoor(tile) ? true : hasHorizontalWalls || hasVerticalWalls;
    }

    private isAccessibleTile(tile: CanvasTile): boolean {
        return TILE_PROPERTIES[tile.type].isAccessible ? true : isOpenDoor(tile);
    }

    private isSurfaceTile(tile: CanvasTile): boolean {
        return TILE_PROPERTIES[tile.type].isAccessible ?? isDoor(tile);
    }

    private exploreFromPosition(tiles: CanvasTile[][], start: Position, visited: boolean[][]): void {
        const queue: Position[] = [start];
        const directions = [
            [-1, 0],
            [1, 0],
            [0, -1],
            [0, 1],
        ];
        const gridSize = tiles.length;

        while (queue.length > 0) {
            const current = queue.shift();
            if (!current) continue;

            directions.forEach(([dRow, dCol]) => {
                const newRow = current.row + dRow;
                const newCol = current.col + dCol;

                if (this.isValidPosition(newRow, newCol, gridSize) && !visited[newRow][newCol] && this.isAccessibleTile(tiles[newRow][newCol])) {
                    visited[newRow][newCol] = true;
                    queue.push({ row: newRow, col: newCol });
                }
            });
        }
    }

    private isValidPosition(row: number, col: number, gridSize: number): boolean {
        return row >= 0 && row < gridSize && col >= 0 && col < gridSize;
    }
}
