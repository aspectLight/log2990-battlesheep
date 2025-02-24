import { computed, Injectable, signal } from '@angular/core';
import { BONE_REQUIREMENTS_BY_SIZE, SPAWN_POINTS_REQUIREMENTS_BY_SIZE } from '@app/shared/constants/board.constants';
import { DEFAULT_ITEM_STOCK } from '@app/shared/constants/container.constants';
import { GameMode } from '@app/shared/enums/game-mode.enum';
import { ItemType } from '@app/shared/enums/item.enum';
import { ContainerConfig, ContainerItem } from '@app/shared/interfaces/container.interface';
import { GameSize } from '@shared/enums/game-size.enum';

@Injectable({
    providedIn: 'root',
})
export class ContainerService {
    readonly items = computed(() => this.itemsSignal());

    private readonly itemsSignal = signal<ContainerItem[]>([]);
    private currentGameSize: GameSize | null = null;
    private currentGameMode: GameMode | null = null;
    private initialItems: ContainerItem[] | null = null;

    initialize(boardContainerConfig: ContainerConfig): void {
        this.currentGameSize = boardContainerConfig.gameSize;
        this.currentGameMode = boardContainerConfig.gameMode;

        if (boardContainerConfig.items) {
            this.itemsSignal.set(boardContainerConfig.items);
            this.initialItems = [...boardContainerConfig.items];
            return;
        }

        this.setDefaultContainer();
    }

    addItem(item: ItemType): void {
        this.updateItemStock(item, 1);
    }

    removeItem(item: ItemType): void {
        this.updateItemStock(item, -1);
    }

    reset(): void {
        if (!this.initialItems) {
            throw new Error('Cannot reset: No initial state available');
        }
        this.itemsSignal.set([...this.initialItems]);
    }

    private setDefaultContainer(): void {
        if (!this.currentGameSize || !this.currentGameMode) {
            throw new Error('Cannot set default container: Game size or mode not initialized');
        }

        const spawnPointStock = SPAWN_POINTS_REQUIREMENTS_BY_SIZE[this.currentGameSize][0].stock;
        const boneStock = BONE_REQUIREMENTS_BY_SIZE[this.currentGameSize][0].stock;

        const defaultItems: ContainerItem[] = [
            { type: ItemType.SpawnPoint, stock: spawnPointStock },
            { type: ItemType.Bone, stock: boneStock },
            { type: ItemType.Potion, stock: DEFAULT_ITEM_STOCK },
            { type: ItemType.Trap, stock: DEFAULT_ITEM_STOCK },
            { type: ItemType.Switch, stock: DEFAULT_ITEM_STOCK },
            { type: ItemType.Gate, stock: DEFAULT_ITEM_STOCK },
            { type: ItemType.Booster, stock: DEFAULT_ITEM_STOCK },
            { type: ItemType.Earthquake, stock: DEFAULT_ITEM_STOCK },
        ];

        if (this.currentGameMode === GameMode.CaptureTheFlag) {
            defaultItems.push({ type: ItemType.Flag, stock: 1 });
        }

        this.itemsSignal.set(defaultItems);
        this.initialItems = [...defaultItems];
    }

    private updateItemStock(item: ItemType, delta: number): void {
        this.itemsSignal.update((currentItems: ContainerItem[]) => {
            return currentItems.map((containerItem: ContainerItem) => {
                if (containerItem.type === item) {
                    const newStock = containerItem.stock + delta;
                    if (newStock >= 0) {
                        return { ...containerItem, stock: newStock };
                    }
                }
                return containerItem;
            });
        });
    }
}
