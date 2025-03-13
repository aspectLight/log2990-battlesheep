import { ItemType } from '@common/enums/item.enum';

export interface ContainerConfig {
    items: ContainerItem[];
}

export interface ContainerItem {
    stock: number;
    type: ItemType;
}
