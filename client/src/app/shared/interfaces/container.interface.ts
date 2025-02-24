import { ItemType } from '@shared/enums/item.enum';

export interface ContainerConfig {
    items: ContainerItem[];
}

export interface ContainerItem {
    stock: number;
    type: ItemType;
}
