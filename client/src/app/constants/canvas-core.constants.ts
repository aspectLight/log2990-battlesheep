import { CanvasContainerConfig, DragDataTransfer, PathRenderOptions, TileRenderOptions } from '@app/interfaces/canvas.interface';
import { ItemTrackingConfig } from '@app/interfaces/game.interface';

/**
 * Core canvas dimensions and sizing
 */
export const CANVAS_DIMENSION_PX = 500;

/**
 * HTML element types used in canvas creation
 */
export const DOM_ELEMENT_TYPES = {
    div: 'div',
    canvas: 'canvas',
} as const;

/**
 * Canvas layer z-index values for proper stacking
 */
export const LAYER_STACK_ORDER = {
    tile: 1,
    highlight: 2,
    edgeHighlight: 3,
    item: 4,
    avatar: 5,
    path: 6,
    info: 7,
} as const;

/**
 * Canvas context and rendering constants
 */
export const STANDARD_CONTEXT_TYPE = '2d';
export const EXPORT_IMAGE_FORMAT = 'image/png';
export const DYNAMIC_STYLE_VALUE = 'auto';
export const HIDDEN_STYLE_VALUE = 'none';
export const RENDER_BATCH_SIZE = 10;
export const HIGHLIGHT_COLOR = 'rgba(255, 255, 0, 0.3)';

export const CONTAINER_LAYOUT: CanvasContainerConfig = {
    position: 'relative',
    width: '100%',
    height: '100%',
} as const;

/**
 * Drag and drop related constants
 */
export const DRAG_DATA_CONFIG: DragDataTransfer = {
    dataType: 'text/plain',
    data: '',
} as const;

export const ITEM_TRACKING: ItemTrackingConfig = {
    trackBy: (item) => item.type,
} as const;

/**
 * Default render options for different canvas elements
 */
export const DEFAULT_TILE_RENDER_OPTIONS: TileRenderOptions = {
    clearBeforeDraw: false,
} as const;

export const DEFAULT_PATH_RENDER_OPTIONS: PathRenderOptions = {
    clearBeforeDraw: true,
} as const;
