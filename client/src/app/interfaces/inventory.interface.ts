import { ItemType } from '@common/enums/item.enum';

export interface InventoryItem {
    readonly type: ItemType;
    readonly imagePath: string;
    readonly name: string;
}
