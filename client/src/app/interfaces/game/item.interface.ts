import { BasePositioned, IdentifiableObject } from '@app/interfaces/core/base.interface';
import { ItemType } from '@common/enums/item.enum';

export interface BaseItem {
    type: ItemType;
}

export interface CanvasItem extends IdentifiableObject, BasePositioned, BaseItem {}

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

export interface InventoryItem extends BaseItem {}
