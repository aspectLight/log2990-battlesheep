import { ITEM_IMAGES_PATHS } from '@app/constants/images.constants';
import { InventoryItem } from '@app/interfaces/inventory.interface';
import { ItemType } from '@common/enums/item.enum';

/**
 * Mock inventory items for demonstration
 */
export const MOCK_INVENTORY_ITEMS: readonly InventoryItem[] = [
    {
        type: ItemType.Potion,
        imagePath: ITEM_IMAGES_PATHS[ItemType.Potion],
        name: 'Potion de Vie',
    },
    {
        type: ItemType.Bone,
        imagePath: ITEM_IMAGES_PATHS[ItemType.Bone],
        name: 'Os Magique',
    },
];
