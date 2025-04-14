import { ItemType } from '@common/enums/item.enum';

export function isValidItemType(value: unknown): value is ItemType {
    return value === null || value === undefined ? false : typeof value === 'string' && Object.values(ItemType).includes(value as ItemType);
}
