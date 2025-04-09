import { BasePositioned, IdentifiableObject } from '@app/interfaces/core/base.interface';
import { ItemType } from '@common/enums/item.enum';

export interface CanvasItem extends IdentifiableObject, BasePositioned {
    type: ItemType;
}

export interface ContainerConfig {
    items: ContainerItem[];
}

export interface ContainerItem {
    stock: number;
    type: ItemType;
}

export interface ItemTrackingConfig {
    trackBy: (item: ContainerItem) => string;
}

export interface InventoryItem {
    readonly type: ItemType;
}
