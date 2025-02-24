import { ItemType } from '@shared/enums/item.enum';
import { TileType } from '@shared/enums/tile.enum';

export const TILE_BUTTON_LABELS = {
    water: 'Eau',
    door: 'Porte',
    wall: 'Mur',
    ice: 'Glace',
} as const;

export const TILE_BUTTON_TITLES = {
    water: "Appliquer tuile d'eau",
    door: 'Placer une porte',
    wall: 'Appliquer tuile de mur',
    ice: 'Appliquer tuile de glace',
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

type TileImage = string | { open: string; closed: string };

export const TILE_IMAGES: Record<TileType, TileImage> = {
    [TileType.Water]: '/assets/shared/tiles/water.png',
    [TileType.Wall]: '/assets/shared/tiles/wall.png',
    [TileType.Ice]: '/assets/shared/tiles/ice.png',
    [TileType.Door]: {
        open: '/assets/shared/tiles/door-open.png',
        closed: '/assets/shared/tiles/door-closed.png',
    },
    [TileType.Grass]: '/assets/shared/tiles/grass.png',
} as const;

export const ITEM_IMAGES: Record<ItemType, string> = {
    [ItemType.Potion]: '/assets/shared/items/potion.png',
    [ItemType.Trap]: '/assets/shared/items/trap.png',
    [ItemType.Switch]: '/assets/shared/items/switch.png',
    [ItemType.Gate]: '/assets/shared/items/gate.png',
    [ItemType.Booster]: '/assets/shared/items/booster.png',
    [ItemType.SpawnPoint]: '/assets/shared/items/spawn-point.png',
    [ItemType.Bone]: '/assets/shared/items/bone.png',
    [ItemType.Earthquake]: '/assets/shared/items/earthquake.png',
    [ItemType.Flag]: '/assets/shared/items/flag.png',
} as const;

export const NAME_MAX_LENGTH = 50;
export const NAME_MIN_LENGTH = 3;

export const NAME_INVALID_CHARS_ERROR = 'Name can only contain letters, numbers, spaces and hyphens';
export const NAME_WHITESPACE_ERROR = 'Name cannot consist of only spaces';
export const NAME_MIN_LENGTH_ERROR = `Name must be at least ${NAME_MIN_LENGTH} characters`;
export const NAME_MAX_LENGTH_ERROR = `Name cannot exceed ${NAME_MAX_LENGTH} characters`;

export const DESCRIPTION_MAX_LENGTH = 300;
export const DESCRIPTION_MIN_LENGTH = 10;

export const DESCRIPTION_WHITESPACE_ERROR = 'Description cannot consist of only spaces';
export const DESCRIPTION_MIN_LENGTH_ERROR = `Description must be at least ${DESCRIPTION_MIN_LENGTH} characters`;
export const DESCRIPTION_MAX_LENGTH_ERROR = `Description cannot exceed ${DESCRIPTION_MAX_LENGTH} characters`;

export const CANVAS_SIZE = 640;

export const VALIDATION_MESSAGES = {
    boardNotInitialized: 'Board is not initialized',
    flagRequirement: 'Capture The Flag mode requires exactly one flag',
    spawnPointRequirements: 'Incorrect number of spawn points for the selected map size',
    minimumItemsRequirements: 'Not enough items placed on the board',
    doorRequirements: 'Some doors are not properly connected to walls',
    surfaceRequirements: 'More than 50% of the board must be accessible surface',
    accessibility: 'All accessible tiles must be connected',
    invalidMetadata: 'Please complete the game metadata form correctly',
} as const;
