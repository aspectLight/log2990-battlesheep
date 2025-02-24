import { ItemType } from '@shared/enums/item.enum';
import { TileType } from '@shared/enums/tile.enum';

export function isTileType(value: unknown): value is TileType {
    return typeof value === 'string' && Object.values(TileType).includes(value as TileType);
}

export function isValidItemType(value: unknown): value is ItemType {
    if (value === null || value === undefined) return false;
    return typeof value === 'string' && Object.values(ItemType).includes(value as ItemType);
}
