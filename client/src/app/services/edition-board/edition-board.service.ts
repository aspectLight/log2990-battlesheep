import { Injectable, OnDestroy, computed, inject } from '@angular/core';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { BoardValidationState } from '@app/interfaces/game/board.interface';
import { CanvasItem } from '@app/interfaces/game/item.interface';
import { CanvasTile } from '@app/interfaces/game/terrain.interface';

import { BoardStateService } from '@app/services/board-state/board-state.service';
import { BoardVerifierService } from '@app/services/board-verifier/board-verifier.service';
import { DoorState, TileType } from '@common/enums/tile.enum';

@Injectable({
    providedIn: 'root',
})
export class EditionBoardService implements OnDestroy {
    readonly gameMode = computed(() => {
        const currentConfig = this.boardState.getConfigSnapshot();
        return currentConfig.gameMode;
    });

    readonly validationState = computed(() => {
        if (!this.isInitialized()) return null;
        const currentState = this.boardState.getStateSnapshot();
        const currentConfig = this.boardState.getConfigSnapshot();

        return {
            flagRequirement: this.verifierService.verifyFlagRequirement(currentState.items, currentConfig.gameMode),
            spawnPointRequirements: this.verifierService.verifySpawnPointRequirements(currentState.items, currentConfig.gameSize),
            minimumItemsRequirements: this.verifierService.verifyMinimumItemsRequirements(currentState.items, currentConfig.gameSize),
            doorRequirements: this.verifierService.verifyDoorRequirements(currentState.tiles),
            surfaceRequirements: this.verifierService.verifySurfaceRequirements(currentState.tiles),
            accessibility: this.verifierService.verifyAccessibility(currentState.tiles),
        } as BoardValidationState;
    });

    readonly isValid = computed(() => {
        const validation = this.validationState();
        return validation ? Object.values(validation).every((v) => v) : false;
    });

    private readonly boardState = inject(BoardStateService);
    private readonly verifierService = inject(BoardVerifierService);

    async addItemToBoard(item: CanvasItem): Promise<void> {
        const currentState = this.boardState.getStateSnapshot();
        const newState = {
            ...currentState,
            items: [...currentState.items, item],
        };
        this.boardState.state.set(newState);
        await this.boardState.markItemDirty(item.position);
    }

    async moveItem(item: CanvasItem, newPosition: Position): Promise<void> {
        const oldPosition = { ...item.position };
        const currentState = this.boardState.getStateSnapshot();

        const newState = {
            ...currentState,
            items: currentState.items.map((i: CanvasItem) => (i === item ? { ...i, position: newPosition } : i)),
        };

        this.boardState.state.set(newState);
        await this.boardState.markItemDirty(oldPosition);
        await this.boardState.markItemDirty(newPosition);
    }

    async removeItemAtPosition(position: Position): Promise<boolean> {
        const currentState = this.boardState.getStateSnapshot();
        const itemIndex = currentState.items.findIndex((item) => item.position.row === position.row && item.position.col === position.col);
        if (itemIndex === -1) return false;

        const newState = {
            ...currentState,
            items: [...currentState.items.slice(0, itemIndex), ...currentState.items.slice(itemIndex + 1)],
        };

        this.boardState.state.set(newState);
        await this.boardState.markItemDirty(position);
        return true;
    }

    async changeTileAt(position: Position, newBackgroundType: TileType): Promise<boolean> {
        const newTiles = this.createUpdatedTiles(position, newBackgroundType);
        await this.updateBoardState(newTiles, position);
        return this.isValid();
    }

    async toggleTileState(position: Position): Promise<boolean> {
        const currentState = this.boardState.getStateSnapshot();
        const tile = currentState.tiles[position.row][position.col];

        if (tile.type !== TileType.Door) {
            return false;
        }

        const updatedTiles = [...currentState.tiles];
        updatedTiles[position.row] = [...updatedTiles[position.row]];
        updatedTiles[position.row][position.col] = {
            ...tile,
            doorState: tile.doorState === DoorState.Open ? DoorState.Closed : DoorState.Open,
        };

        const newState = { ...currentState, tiles: updatedTiles };
        this.boardState.state.set(newState);
        await this.boardState.markTileDirty(position);
        return this.isValid();
    }

    async moveItemWithValidation(sourcePosition: Position, targetPosition: Position): Promise<Position | null> {
        const currentItem = this.boardState.findItemAtPosition(sourcePosition);
        if (!currentItem) return null;

        const gridSize = this.boardState.getGridSize();
        if (!this.isWithinGrid(targetPosition, gridSize)) {
            return null;
        }

        const tile = this.boardState.getTileAt(targetPosition);
        if (tile.type === TileType.Wall || tile.type === TileType.Door || this.boardState.findItemAtPosition(targetPosition)) {
            return this.findMovedItemPosition(currentItem, sourcePosition, targetPosition);
        }

        const removed = await this.removeItemAtPosition(sourcePosition);
        if (!removed) return null;

        await this.addItemToBoard({
            id: currentItem.id,
            type: currentItem.type,
            position: targetPosition,
        });

        return targetPosition;
    }

    findMovedItemPosition(currentItem: CanvasItem, sourcePosition: Position, targetPosition: Position): Position | null {
        const movedItem = this.boardState.findItemAtPosition(targetPosition);
        if (movedItem && movedItem.type === currentItem.type) {
            return targetPosition;
        }

        for (let row = targetPosition.row - 2; row <= targetPosition.row + 2; row++) {
            for (let col = targetPosition.col - 2; col <= targetPosition.col + 2; col++) {
                const nearbyItem = this.boardState.findItemAtPosition({ row, col });
                if (nearbyItem && nearbyItem.type === currentItem.type && !this.isSamePosition({ row, col }, sourcePosition)) {
                    return { row, col };
                }
            }
        }
        return null;
    }

    isSamePosition(pos1: Position, pos2: Position): boolean {
        return pos1.row === pos2.row && pos1.col === pos2.col;
    }

    isWithinGrid(position: Position, gridSize: number): boolean {
        return position.row >= 0 && position.row < gridSize && position.col >= 0 && position.col < gridSize;
    }

    findTilesByType(tileType: TileType): Position[] {
        if (!this.isInitialized()) return [];

        const currentState = this.boardState.getStateSnapshot();
        const positions: Position[] = [];

        const gridSize = this.boardState.getGridSize();
        for (let row = 0; row < gridSize; row++) {
            for (let col = 0; col < gridSize; col++) {
                const position = { row, col };
                const tile = currentState.tiles[row][col];
                if (tile.type === tileType) {
                    positions.push(position);
                }
            }
        }

        return positions;
    }

    ngOnDestroy(): void {
        this.resetBoard();
    }

    private createUpdatedTiles(position: Position, newBackgroundType: TileType): CanvasTile[][] {
        const currentState = this.boardState.getStateSnapshot();

        return currentState.tiles.map((rowTiles: CanvasTile[], rowIndex: number) =>
            rowIndex === position.row
                ? rowTiles.map((tile: CanvasTile, columnIndex: number) => {
                      if (columnIndex === position.col) {
                          return this.createUpdatedTile(tile, newBackgroundType);
                      }
                      return tile;
                  })
                : rowTiles,
        );
    }

    private createUpdatedTile(originalTile: CanvasTile, newBackgroundType: TileType): CanvasTile {
        const newTile = { ...originalTile, type: newBackgroundType };

        if (newBackgroundType === TileType.Door) {
            newTile.doorState = DoorState.Closed;
        } else if (originalTile.type === TileType.Door) {
            delete newTile.doorState;
        }

        return newTile;
    }

    private async updateBoardState(newTiles: CanvasTile[][], position: Position): Promise<void> {
        const currentState = this.boardState.getStateSnapshot();
        const newState = {
            ...currentState,
            tiles: newTiles,
        };
        this.boardState.state.set(newState);
        await this.boardState.markTileDirty(position);
    }

    private resetBoard(): void {
        this.boardState.state.set(null);
        this.boardState.config.set(null);
    }

    private isInitialized(): boolean {
        return this.boardState.state() !== null && this.boardState.config() !== null;
    }
}
