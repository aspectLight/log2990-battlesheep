import { computed, Injectable, signal } from '@angular/core';
import { ContainerConfig, ContainerItem } from '@app/shared/interfaces/game-edition/container.interface';
import { ItemType } from '@common/enums/item.enum';

@Injectable({
    providedIn: 'root',
})
export class ContainerService {
    readonly items = computed(() => this.itemsSignal());

    private readonly itemsSignal = signal<ContainerItem[]>([]);

    initialize(boardContainerConfig: ContainerConfig): void {
        this.itemsSignal.set(boardContainerConfig.items);
    }

    addItem(item: ItemType): void {
        this.updateItemStock(item, 1);
    }

    removeItem(item: ItemType): void {
        this.updateItemStock(item, -1);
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
