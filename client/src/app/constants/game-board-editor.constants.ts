import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';
import { VALIDATION_MESSAGES } from './game-validation-messages.constants';

export const BOARD_SIZES = {
    [GameSize.Small]: {
        size: GameSize.Small,
        requiredItems: 5,
    },
    [GameSize.Medium]: {
        size: GameSize.Medium,
        requiredItems: 8,
    },
    [GameSize.Large]: {
        size: GameSize.Large,
        requiredItems: 12,
    },
} as const;

export const SPAWN_POINTS_REQUIREMENTS_BY_SIZE: Record<GameSize, { type: ItemType; stock: number }[]> = {
    [GameSize.Small]: [{ type: ItemType.SpawnPoint, stock: 2 }],
    [GameSize.Medium]: [{ type: ItemType.SpawnPoint, stock: 4 }],
    [GameSize.Large]: [{ type: ItemType.SpawnPoint, stock: 6 }],
};

export const BONE_REQUIREMENTS_BY_SIZE: Record<GameSize, { type: ItemType; stock: number }[]> = {
    [GameSize.Small]: [{ type: ItemType.Bone, stock: 2 }],
    [GameSize.Medium]: [{ type: ItemType.Bone, stock: 4 }],
    [GameSize.Large]: [{ type: ItemType.Bone, stock: 6 }],
};

export const TILE_PROPERTIES: Record<TileType, { isAccessible: boolean }> = {
    [TileType.Water]: { isAccessible: false },
    [TileType.Wall]: { isAccessible: false },
    [TileType.Ice]: { isAccessible: true },
    [TileType.Door]: { isAccessible: false },
    [TileType.Grass]: { isAccessible: true },
};

export const DEFAULT_TILE = TileType.Grass;

export const TILE_BUTTON_TITLES: Record<TileType, string> = {
    [TileType.Water]: "Appliquer tuile d'eau",
    [TileType.Door]: 'Placer une porte',
    [TileType.Wall]: 'Appliquer tuile de mur',
    [TileType.Ice]: 'Appliquer tuile de glace',
    [TileType.Grass]: "Appliquer tuile d'herbe",
} as const;

export const ITEM_LABELS: Record<ItemType, string> = {
    [ItemType.Potion]: 'Potion',
    [ItemType.Trap]: 'Piège',
    [ItemType.Switch]: 'Interrupteur',
    [ItemType.Gate]: 'Portail',
    [ItemType.Booster]: 'Booster',
    [ItemType.SpawnPoint]: 'Point de départ',
    [ItemType.Bone]: 'Os',
    [ItemType.Earthquake]: 'Tremblement',
    [ItemType.Flag]: 'Drapeau',
} as const;

export const TILE_BUTTON_LABELS: Record<TileType, string> = {
    [TileType.Water]: 'Eau',
    [TileType.Door]: 'Porte',
    [TileType.Wall]: 'Mur',
    [TileType.Ice]: 'Glace',
    [TileType.Grass]: 'Herbe',
} as const;

export const ITEM_DESCRIPTIONS: Record<ItemType, string> = {
    [ItemType.Potion]: 'Restaure les points de vie',
    [ItemType.Trap]: 'Inflige des dégâts aux joueurs qui marchent dessus',
    [ItemType.Switch]: 'Active ou désactive une porte à distance',
    [ItemType.Gate]: 'Permet de se téléporter à un autre portail',
    [ItemType.Booster]: 'Augmente temporairement les attributs du joueur',
    [ItemType.SpawnPoint]: 'Point de départ pour les joueurs',
    [ItemType.Bone]: 'Objet à collecter pour gagner des points',
    [ItemType.Earthquake]: 'Provoque un tremblement qui affecte tous les joueurs proches',
    [ItemType.Flag]: 'Objectif à capturer pour gagner des points',
};

export const VALIDATION_ITEMS_CONFIG = {
    spawnPoints: {
        name: 'Points de réapparition',
        icon: 'pin_drop',
        getMessage: () => VALIDATION_MESSAGES.spawnPointRequirements,
    },
    minimumItems: {
        name: "Nombre minimum d'objets",
        icon: 'inventory_2',
        getMessage: () => VALIDATION_MESSAGES.minimumItemsRequirements,
    },
    doors: {
        name: 'Portes',
        icon: 'door_front',
        getMessage: () => VALIDATION_MESSAGES.doorRequirements,
    },
    surface: {
        name: 'Surface',
        icon: 'grid_on',
        getMessage: () => VALIDATION_MESSAGES.surfaceRequirements,
    },
    accessibility: {
        name: 'Accessibilité',
        icon: 'accessibility',
        getMessage: () => VALIDATION_MESSAGES.accessibility,
    },
    gameName: {
        name: 'Nom du jeu',
        icon: 'title',
        getMessage: (errors: string[]) => errors.join(', '),
    },
    gameDescription: {
        name: 'Description du jeu',
        icon: 'description',
        getMessage: (errors: string[]) => errors.join(', '),
    },
    boardInit: {
        name: 'Initialisation du plateau',
        icon: 'error_outline',
        getMessage: () => VALIDATION_MESSAGES.boardNotInitialized,
    },
};
