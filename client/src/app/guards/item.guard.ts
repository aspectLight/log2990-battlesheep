import { ItemType } from '@common/enums/item.enum';

export function isValidItemType(value: unknown): value is ItemType {
    if (value === null || value === undefined) return false;
    return typeof value === 'string' && Object.values(ItemType).includes(value as ItemType);
}
