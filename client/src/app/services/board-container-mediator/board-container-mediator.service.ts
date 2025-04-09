import { inject, Injectable, Signal } from '@angular/core';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { v4 as uuidv4 } from 'uuid';

import { BONE_REQUIREMENTS_BY_SIZE, SPAWN_POINTS_REQUIREMENTS_BY_SIZE } from '@app/constants/game-board-editor.constants';
import { GAME_SIZE_MAP } from '@app/constants/game-size.constants';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { BoardConfig } from '@app/interfaces/game/board.interface';
import { GameEditionConfig } from '@app/interfaces/game/game-config.interface';
import { ContainerConfig, ContainerItem } from '@app/interfaces/game/item.interface';
import { ContainerService } from '@app/services/container/container.service';
import { EditionBoardService } from '@app/services/edition-board/edition-board.service';
import { GameMode } from '@common/enums/game-mode.enum';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';

@Injectable({
    providedIn: 'root',
})
export class BoardContainerMediator {
    private readonly boardService = inject(EditionBoardService);
    private readonly containerService = inject(ContainerService);
    private readonly boardStateService = inject(BoardStateService);

    async initialize(config: GameEditionConfig): Promise<void> {
        const boardConfig: BoardConfig = {
            gameMode: config.gameMode,
            gameSize: config.gameSize,
            tiles: config.tiles,
            items: config.items,
        };
        await this.boardStateService.initialize(boardConfig);
        const containerConfig = this.createContainerConfig(boardConfig);
        this.containerService.initialize(containerConfig);
    }

    getContainerItems(): Signal<ContainerItem[]> {
        return this.containerService.items;
    }

    async removeItem(position: Position): Promise<void> {
        const item = this.boardStateService.findItemAtPosition(position);
        if (!item) return;

        const removalSuccess = await this.boardService.removeItemAtPosition(position);
        if (removalSuccess) {
            this.containerService.addItem(item.type);
        }
    }

    async moveItem(sourcePosition: Position, targetPosition: Position): Promise<void> {
        const item = this.boardStateService.findItemAtPosition(sourcePosition);
        if (!item) return;

        const validTargetPos = this.findValidTargetPosition(targetPosition);
        if (!validTargetPos) return;

        await this.performItemMove(sourcePosition, validTargetPos);
    }

    async dropItem(type: ItemType, targetPosition: Position): Promise<void> {
        const tile = this.boardStateService.getTileAt(targetPosition);
        if (tile.type === TileType.Wall || tile.type === TileType.Door) return;
        if (this.boardStateService.findItemAtPosition(targetPosition)) return;

        await this.boardService.addItemToBoard({
            id: uuidv4(),
            type,
            position: targetPosition,
        });

        this.containerService.removeItem(type);
    }

    private createContainerConfig(boardConfig: BoardConfig): ContainerConfig {
        const itemCounts = this.countExistingItems(boardConfig);
        return {
            items: this.calculateAvailableItems(boardConfig, itemCounts),
        };
    }

    private countExistingItems(boardConfig: BoardConfig): Map<ItemType, number> {
        const itemCounts = new Map<ItemType, number>();
        Object.values(ItemType).forEach((type) => itemCounts.set(type as ItemType, 0));
        boardConfig.items?.forEach((item) => {
            const currentCount = itemCounts.get(item.type) ?? 0;
            itemCounts.set(item.type, currentCount + 1);
        });
        return itemCounts;
    }

    private calculateAvailableItems(boardConfig: BoardConfig, itemCounts: Map<ItemType, number>): ContainerItem[] {
        return Object.values(ItemType)
            .filter((type) => type !== ItemType.Flag || boardConfig.gameMode === GameMode.CaptureTheFlag)
            .map((type) => ({
                type: type as ItemType,
                stock: this.getItemStock(type as ItemType, itemCounts, boardConfig),
            }));
    }

    private getItemStock(type: ItemType, itemCounts: Map<ItemType, number>, boardConfig: BoardConfig): number {
        const count = itemCounts.get(type) ?? 0;
        if (type === ItemType.SpawnPoint) {
            const maxSpawnPoints = SPAWN_POINTS_REQUIREMENTS_BY_SIZE[boardConfig.gameSize][0].stock;
            return Math.max(0, maxSpawnPoints - count);
        }
        if (type === ItemType.Bone) {
            const maxBones = BONE_REQUIREMENTS_BY_SIZE[boardConfig.gameSize][0].stock;
            return Math.max(0, maxBones - count);
        }
        if (type === ItemType.Flag) {
            return boardConfig.gameMode === GameMode.CaptureTheFlag ? Math.max(0, 2 - count) : 0;
        }
        return Math.max(0, 2 - count);
    }

    private findValidTargetPosition(targetPosition: Position): Position | null {
        if (this.isValidPosition(targetPosition)) {
            return targetPosition;
        }
        return this.findNearestValidPosition(targetPosition);
    }

    private isValidPosition(position: Position): boolean {
        const tile = this.boardStateService.getTileAt(position);
        return tile.type !== TileType.Wall && tile.type !== TileType.Door && !this.boardStateService.findItemAtPosition(position);
    }

    private findNearestValidPosition(targetPosition: Position): Position | null {
        const maxDistance = 2;
        const gridSize = GAME_SIZE_MAP[this.boardStateService.gameSize()];
        return this.findValidPositionInRange(targetPosition, maxDistance, gridSize);
    }

    private findValidPositionInRange(position: Position, maxDistance: number, gridSize: number): Position | null {
        for (let distance = 1; distance <= maxDistance; distance++) {
            const candidate = this.findValidPositionAtDistance(position, distance, gridSize);
            if (candidate) return candidate;
        }
        return null;
    }

    private findValidPositionAtDistance(position: Position, distance: number, gridSize: number): Position | null {
        for (let dx = -distance; dx <= distance; dx++) {
            for (let dy = -distance; dy <= distance; dy++) {
                if (dx === 0 && dy === 0) continue;
                const candidate = { row: position.row + dy, col: position.col + dx };
                if (this.boardService.isWithinGrid(candidate, gridSize) && this.isValidPosition(candidate)) {
                    return candidate;
                }
            }
        }
        return null;
    }

    private async performItemMove(from: Position, to: Position): Promise<void> {
        const item = this.boardStateService.findItemAtPosition(from);
        if (!item) return;

        const removed = await this.boardService.removeItemAtPosition(from);
        if (!removed) return;

        await this.boardService.addItemToBoard({
            id: item.id,
            type: item.type,
            position: to,
        });
    }
}
