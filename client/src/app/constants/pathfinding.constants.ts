import { TileType } from '@common/enums/tile.enum';

export const TILE_MOVEMENT_COSTS: Record<TileType, number> = {
    [TileType.Ice]: 0,
    [TileType.Grass]: 1,
    [TileType.Door]: 1,
    [TileType.Water]: 2,
    [TileType.Wall]: -1,
} as const;
