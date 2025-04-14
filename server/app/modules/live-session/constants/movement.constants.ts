import { TileType } from '@common/enums/tile.enum';

export const TILE_COSTS: Record<TileType, number> = {
    [TileType.Ice]: 0,
    [TileType.Grass]: 1,
    [TileType.Door]: 1,
    [TileType.Water]: 2,
    [TileType.Wall]: -1,
};

export const MOVEMENT_DELAY_MS = 150;
