import { TileType } from '@common/enums/tile.enum';

export type TileSelection = TileType | null;

export interface BaseRenderOptions {
    clearBeforeDraw?: boolean;
}

export type PathRenderOptions = BaseRenderOptions;
export type TileRenderOptions = BaseRenderOptions;
