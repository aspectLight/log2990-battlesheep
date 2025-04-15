import { computed, Injectable, signal, Signal, WritableSignal } from '@angular/core';
import { ContainerConfig, ContainerItem } from '@app/interfaces/game/item.interface';
import { ItemType } from '@common/enums/item.enum';

@Injectable({
    providedIn: 'root',
})
export class ContainerService {
    readonly items: Signal<ContainerItem[]> = computed(() => this.itemsSignal());
    private readonly itemsSignal: WritableSignal<ContainerItem[]> = signal<ContainerItem[]>([]);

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
                const newStock = containerItem.type === item ? containerItem.stock + delta : containerItem.stock;
                return containerItem.type === item && newStock >= 0 ? { ...containerItem, stock: newStock } : containerItem;
            });
        });
    }
}
