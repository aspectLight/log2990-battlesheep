import { Avatar } from '@common/enums/avatar.enum';
import { Position } from '@shared/interfaces/common/position.interface';

/**
 * Position interface for canvas coordinates
 */
export interface CanvasPosition {
    readonly row: number;
    readonly col: number;
}

export interface CellDimensions {
    readonly x: number;
    readonly y: number;
    readonly width: number;
    readonly height: number;
}

/**
 * Image URL interfaces for different states
 */
export interface DoorImageUrl {
    readonly open: string;
    readonly closed: string;
}

export interface ImageUrlConfig {
    readonly url: string;
    readonly position: CanvasPosition;
}

/**
 * HTML element constants
 */
export const HTML_ELEMENT = {
    div: 'div',
    canvas: 'canvas',
} as const;

/**
 * Direction enum for path rendering
 */
export enum Direction {
    Horizontal = 'horizontal',
    Vertical = 'vertical',
}

/**
 * Z-index configuration for canvas layers
 */
export const Z_INDEX = {
    tile: 1,
    highlight: 2,
    item: 3,
    avatar: 4,
    info: 5,
} as const;

/**
 * Canvas rendering configuration
 */
export const CANVAS_2D_CONTEXT = '2d';
export const IMAGE_TYPE = 'image/png';
export const AUTO_STYLE = 'auto';
export const NONE_STYLE = 'none';
export const BATCH_RENDER_THRESHOLD = 10;

/**
 * Canvas styling constants
 */
export const CANVAS_POSITION = 'auto';
export const HIGHLIGHT_COLOR = 'rgba(255, 255, 0, 0.3)';
export const AVATAR_MOVEMENT_DELAY = 150;

/**
 * Canvas container style configuration
 */
export interface CanvasContainerConfig {
    position: 'relative';
    width: '100%';
    height: '100%';
}

export const CANVAS_CONTAINER_STYLE: CanvasContainerConfig = {
    position: 'relative',
    width: '100%',
    height: '100%',
} as const;

/**
 * Canvas element style configuration
 */
export interface CanvasConfig {
    position: 'absolute';
    left: '0';
    top: '0';
    width: '100%';
    height: '100%';
}

export const CANVAS_STYLE: CanvasConfig = {
    position: 'absolute',
    left: '0',
    top: '0',
    width: '100%',
    height: '100%',
} as const;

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
} as const;

/**
 * Highlight-specific render options and defaults
 */
export type HighlightRenderOptions = BaseRenderOptions;

export const DEFAULT_HIGHLIGHT_RENDER_OPTIONS: HighlightRenderOptions = {
    clearBeforeDraw: true,
} as const;

/**
 * Item-specific render options and defaults
 */
export type ItemRenderOptions = BaseRenderOptions;

export const DEFAULT_ITEM_RENDER_OPTIONS: ItemRenderOptions = {
    clearBeforeDraw: false,
} as const;

/**
 * Path-specific render options and defaults
 */
export type PathRenderOptions = BaseRenderOptions;

export const DEFAULT_PATH_RENDER_OPTIONS: PathRenderOptions = {
    clearBeforeDraw: true,
} as const;

/**
 * Tile-specific render options and defaults
 */
export type TileRenderOptions = BaseRenderOptions;

export const DEFAULT_TILE_RENDER_OPTIONS: TileRenderOptions = {
    clearBeforeDraw: false,
} as const;

export type CanvasRenderer = {
    initializeCanvas: (canvas: HTMLCanvasElement, zIndex: number, pointerEvents: string) => void;
};
