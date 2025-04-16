import { TILE_EFFECT_DESCRIPTIONS } from '@app/constants/canvas-renderers.constants';
import { ITEM_DESCRIPTIONS, ITEM_LABELS } from '@app/constants/game-board-editor.constants';
import { ElementInfo } from '@app/interfaces/ui/info-display.interface';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';

export const DESCRIPTION_TEMPLATES = {
    playerStats: (combatsWon: number, actionsPerRound: number): string =>
        `Combat gagnés: ${combatsWon || 0}\nActions par tour: ${actionsPerRound || 1}`,

    tileDescription: (description: string, effects: string): string => `${description}\nEffet: ${effects}`,

    doorState: (state: DoorState): string =>
        state === DoorState.Closed ? '\nÉtat: Fermé - Ne peut pas être traversée' : '\nÉtat: Ouvert - Peut être traversée',
};

export const TILE_INFO: Record<TileType, ElementInfo> = {
    [TileType.Grass]: {
        name: 'Herbe',
        description: 'Terrain de base',
        effects: TILE_EFFECT_DESCRIPTIONS[TileType.Grass],
    },
    [TileType.Water]: {
        name: 'Eau',
        description: 'Terrain difficile',
        effects: TILE_EFFECT_DESCRIPTIONS[TileType.Water],
    },
    [TileType.Wall]: {
        name: 'Mur',
        description: 'Obstacle infranchissable',
        effects: TILE_EFFECT_DESCRIPTIONS[TileType.Wall],
    },
    [TileType.Ice]: {
        name: 'Glace',
        description: 'Surface glissante',
        effects: TILE_EFFECT_DESCRIPTIONS[TileType.Ice],
    },
    [TileType.Door]: {
        name: 'Porte',
        description: 'Peut être ouverte ou fermée',
        effects: TILE_EFFECT_DESCRIPTIONS[TileType.Door],
    },
};

export const ITEM_INFO: Record<ItemType, ElementInfo> = {
    [ItemType.Potion]: {
        name: ITEM_LABELS[ItemType.Potion],
        description: ITEM_DESCRIPTIONS[ItemType.Potion],
    },
    [ItemType.Boat]: {
        name: ITEM_LABELS[ItemType.Boat],
        description: ITEM_DESCRIPTIONS[ItemType.Boat],
    },
    [ItemType.WaterSword]: {
        name: ITEM_LABELS[ItemType.WaterSword],
        description: ITEM_DESCRIPTIONS[ItemType.WaterSword],
    },
    [ItemType.FlyingBoots]: {
        name: ITEM_LABELS[ItemType.FlyingBoots],
        description: ITEM_DESCRIPTIONS[ItemType.FlyingBoots],
    },
    [ItemType.Booster]: {
        name: ITEM_LABELS[ItemType.Booster],
        description: ITEM_DESCRIPTIONS[ItemType.Booster],
    },
    [ItemType.SpawnPoint]: {
        name: ITEM_LABELS[ItemType.SpawnPoint],
        description: ITEM_DESCRIPTIONS[ItemType.SpawnPoint],
    },
    [ItemType.Random]: {
        name: ITEM_LABELS[ItemType.Random],
        description: ITEM_DESCRIPTIONS[ItemType.Random],
    },
    [ItemType.IceShield]: {
        name: ITEM_LABELS[ItemType.IceShield],
        description: ITEM_DESCRIPTIONS[ItemType.IceShield],
    },
    [ItemType.Flag]: {
        name: ITEM_LABELS[ItemType.Flag],
        description: ITEM_DESCRIPTIONS[ItemType.Flag],
    },
};
