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
