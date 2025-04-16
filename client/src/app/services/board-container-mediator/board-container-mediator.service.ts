import { inject, Injectable } from '@angular/core';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { v4 as uuidv4 } from 'uuid';

import { RANDOM_REQUIREMENTS_BY_SIZE, SPAWN_POINTS_REQUIREMENTS_BY_SIZE } from '@app/constants/game-board-editor.constants';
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

    async removeItem(position: Position): Promise<void> {
        const item = this.boardStateService.findItemAtPosition(position);
        if (!item) return;

        const removalSuccess = await this.boardService.removeItemAtPosition(position);
        if (removalSuccess) {
            this.containerService.addItem(item.type);
        }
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

        if (type === ItemType.Random) {
            const maxBones = RANDOM_REQUIREMENTS_BY_SIZE[boardConfig.gameSize][0].stock;
            return Math.max(0, maxBones - count);
        }

        if (type === ItemType.Flag) {
            return boardConfig.gameMode === GameMode.CaptureTheFlag ? Math.max(0, 1 - count) : 0;
        }
        return Math.max(0, 1 - count);
    }
}
