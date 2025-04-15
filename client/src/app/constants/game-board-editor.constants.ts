import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';
import { VALIDATION_MESSAGES } from './game-validation-messages.constants';

export const BOARD_SIZES = {
    [GameSize.Small]: {
        size: GameSize.Small,
        requiredItems: 2,
    },
    [GameSize.Medium]: {
        size: GameSize.Medium,
        requiredItems: 4,
    },
    [GameSize.Large]: {
        size: GameSize.Large,
        requiredItems: 6,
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
    [TileType.Water]: { isAccessible: true },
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
    [ItemType.WaterSword]: "Épée d'eau",
    [ItemType.Gate]: 'Portail',
    [ItemType.Booster]: 'Booster',
    [ItemType.SpawnPoint]: 'Point de départ',
    [ItemType.Bone]: 'Os',
    [ItemType.IceShield]: 'Bouclier de glace',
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
    [ItemType.WaterSword]: "Augmente l'attaque lorsque le joueur est sur une tuile d'eau",
    [ItemType.Gate]: 'Permet de se téléporter à un autre portail',
    [ItemType.Booster]: 'Augmente temporairement les attributs du joueur',
    [ItemType.SpawnPoint]: 'Point de départ pour les joueurs',
    [ItemType.Bone]: 'Objets que les joueurs peuvent ramasser',
    [ItemType.IceShield]: 'Procure un bouclier de glace qui augmente la défense sur les tuiles de glace',
    [ItemType.Flag]: 'Drapeau qui peut être capturé par les joueurs',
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
