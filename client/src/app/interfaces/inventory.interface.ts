/**
 * Interface representing an item in the inventory system.
 * Defines the structure for game items with their type, image, and name
 * to ensure consistent item representation throughout the application.
 */
import { ItemType } from '@common/enums/item.enum';

export interface InventoryItem {
    readonly type: ItemType;
    readonly imagePath: string;
    readonly name: string;
}
