import { Avatar } from '@app/shared/enums/avatar.enum';
import { Position } from '@app/shared/interfaces';

/**
 * Z-index constants for canvas layers
 */
export const Z_INDEX = {
    TILE: 1,
    HIGHLIGHT: 2,
    ITEM: 3,
    AVATAR: 4,
    INFO: 5,
} as const;

/**
 * General rendering constants
 */
export const BATCH_RENDER_THRESHOLD = 10;
export const HIGHLIGHT_COLOR = 'rgba(255, 255, 0, 0.3)';
export const AVATAR_MOVEMENT_DELAY = 150;

/**
 * Animation state interface
 */
export interface AnimationState {
    positions: Position[];
    currentIndex: number;
    avatarType: Avatar;
    imageUrl: string;
    image: HTMLImageElement;
}

/**
 * Base interface for all render options
 */
export interface BaseRenderOptions {
    clearBeforeDraw?: boolean;
}

/**
 * Avatar-specific render options and defaults
 */
export interface AvatarRenderOptions extends BaseRenderOptions {
    fadeIn?: boolean;
}

export const DEFAULT_AVATAR_RENDER_OPTIONS: AvatarRenderOptions = {
    fadeIn: false,
    clearBeforeDraw: true,
};

/**
 * Highlight-specific render options and defaults
 */
export type HighlightRenderOptions = BaseRenderOptions;

export const DEFAULT_HIGHLIGHT_RENDER_OPTIONS: HighlightRenderOptions = {
    clearBeforeDraw: true,
};

/**
 * Item-specific render options and defaults
 */
export type ItemRenderOptions = BaseRenderOptions;

export const DEFAULT_ITEM_RENDER_OPTIONS: ItemRenderOptions = {
    clearBeforeDraw: false,
};

/**
 * Path-specific render options and defaults
 */
export type PathRenderOptions = BaseRenderOptions;

export const DEFAULT_PATH_RENDER_OPTIONS: PathRenderOptions = {
    clearBeforeDraw: true,
};

/**
 * Tile-specific render options and defaults
 */
export type TileRenderOptions = BaseRenderOptions;

export const DEFAULT_TILE_RENDER_OPTIONS: TileRenderOptions = {
    clearBeforeDraw: false,
};
