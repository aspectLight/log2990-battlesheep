import { ItemEffectsMap } from '@app/modules/live-session/interfaces/game-mechanics.interfaces';
import { Attribute } from '@common/enums/attribute.enum';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';

export const MAX_INVENTORY_SIZE = 2;
export const NON_PICKABLE_ITEM_TYPES = [ItemType.SpawnPoint];
export const MAX_INVENTORY_DROP_SEARCH_RADIUS = 5;

export const ITEM_ATTRIBUTE_EFFECTS: ItemEffectsMap = {
    [ItemType.Booster]: [
        { attribute: Attribute.Health, value: 2 },
        { attribute: Attribute.Attack, value: 1 },
    ],
    [ItemType.Potion]: [
        { attribute: Attribute.Defense, value: 2 },
        { attribute: Attribute.Attack, value: -1 },
    ],
    [ItemType.WaterSword]: [],
    [ItemType.IceShield]: [],
};

export const ITEM_TERRAIN_EFFECTS = {
    [ItemType.WaterSword]: {
        tileType: TileType.Water,
        attribute: Attribute.Attack,
        value: 2,
        effectKey: 'water-sword',
    },
    [ItemType.IceShield]: {
        tileType: TileType.Ice,
        attribute: Attribute.Defense,
        value: 2,
        effectKey: 'ice-shield',
    },
};
