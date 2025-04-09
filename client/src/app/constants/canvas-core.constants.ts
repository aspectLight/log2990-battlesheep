import { DragDataTransfer } from '@app/interfaces/core/base.interface';
import { CanvasContainerConfig } from '@app/interfaces/core/dimensions.interface';
import { ItemTrackingConfig } from '@app/interfaces/game/item.interface';
import { PathRenderOptions, TileRenderOptions } from '@app/types/canvas.type';

export const CANVAS_DIMENSION_PX = 750;
export const GAME_CANVAS_DIMENSION_PX = 700;

export const DOM_ELEMENT_TYPES = {
    div: 'div',
    canvas: 'canvas',
} as const;

export const LAYER_STACK_ORDER = {
    tile: 1,
    highlight: 2,
    edgeHighlight: 3,
    item: 4,
    avatar: 5,
    path: 6,
    info: 7,
} as const;

export const STANDARD_CONTEXT_TYPE = '2d';
export const EXPORT_IMAGE_FORMAT = 'image/jpeg';
export const DYNAMIC_STYLE_VALUE = 'auto';
export const HIDDEN_STYLE_VALUE = 'none';
export const RENDER_BATCH_SIZE = 10;
export const HIGHLIGHT_COLOR = 'rgba(255, 255, 0, 0.3)';
export const AVATAR_HIGHLIGHT_COLOR = '#ffcc00';
export const AVATAR_HIGHLIGHT_WIDTH = 4;
export const AVATAR_HIGHLIGHT_PADDING = 2;
export const TOOLTIP_DELAY = 500;

export const CONTAINER_LAYOUT: CanvasContainerConfig = {
    position: 'relative',
    width: '100%',
    height: '100%',
} as const;

export const DRAG_DATA_CONFIG: DragDataTransfer = {
    dataType: 'text/plain',
    data: '',
} as const;

export const ITEM_TRACKING: ItemTrackingConfig = {
    trackBy: (item) => item.type,
} as const;

export const DEFAULT_TILE_RENDER_OPTIONS: TileRenderOptions = {
    clearBeforeDraw: false,
} as const;

export const DEFAULT_PATH_RENDER_OPTIONS: PathRenderOptions = {
    clearBeforeDraw: true,
} as const;
