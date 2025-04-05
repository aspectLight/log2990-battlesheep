import { TILE_EFFECT_DESCRIPTIONS } from '@app/constants/canvas-renderers.constants';
import { ITEM_DESCRIPTIONS, ITEM_LABELS } from '@app/constants/game-board-editor.constants';
import { ElementInfo } from '@app/interfaces/element-info.interface';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';

/**
 * Display text templates for game elements
 */
export const DESCRIPTION_TEMPLATES = {
    playerStats: (combatsWon: number, actionsPerRound: number): string =>
        `Combat gagnés: ${combatsWon || 0}\nActions par tour: ${actionsPerRound || 1}`,

    tileDescription: (description: string, effects: string): string => `${description}\nEffet: ${effects}`,

    doorState: (state: DoorState): string =>
        state === DoorState.Closed ? '\nÉtat: Fermé - Ne peut pas être traversée' : '\nÉtat: Ouvert - Peut être traversée',
};

/**
 * Detailed information about tile types
 */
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

/**
 * Detailed information about item types
 */
export const ITEM_INFO: Record<ItemType, ElementInfo> = {
    [ItemType.Potion]: {
        name: ITEM_LABELS[ItemType.Potion],
        description: ITEM_DESCRIPTIONS[ItemType.Potion],
    },
    [ItemType.Trap]: {
        name: ITEM_LABELS[ItemType.Trap],
        description: ITEM_DESCRIPTIONS[ItemType.Trap],
    },
    [ItemType.Switch]: {
        name: ITEM_LABELS[ItemType.Switch],
        description: ITEM_DESCRIPTIONS[ItemType.Switch],
    },
    [ItemType.Gate]: {
        name: ITEM_LABELS[ItemType.Gate],
        description: ITEM_DESCRIPTIONS[ItemType.Gate],
    },
    [ItemType.Booster]: {
        name: ITEM_LABELS[ItemType.Booster],
        description: ITEM_DESCRIPTIONS[ItemType.Booster],
    },
    [ItemType.SpawnPoint]: {
        name: ITEM_LABELS[ItemType.SpawnPoint],
        description: ITEM_DESCRIPTIONS[ItemType.SpawnPoint],
    },
    [ItemType.Bone]: {
        name: ITEM_LABELS[ItemType.Bone],
        description: ITEM_DESCRIPTIONS[ItemType.Bone],
    },
    [ItemType.Earthquake]: {
        name: ITEM_LABELS[ItemType.Earthquake],
        description: ITEM_DESCRIPTIONS[ItemType.Earthquake],
    },
    [ItemType.Flag]: {
        name: ITEM_LABELS[ItemType.Flag],
        description: ITEM_DESCRIPTIONS[ItemType.Flag],
    },
};
