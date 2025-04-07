import { InventoryItem } from '@app/interfaces/inventory.interface';
import { ItemType } from '@common/enums/item.enum';

export const MOCK_INVENTORY_ITEMS: readonly InventoryItem[] = [
    {
        type: ItemType.Potion,
    },
    {
        type: ItemType.Bone,
    },
];
