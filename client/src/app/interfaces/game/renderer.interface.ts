import { Position } from '@app/interfaces/core/coordinate.interface';
import { CanvasItem } from '@app/interfaces/game/item.interface';

/**
 * Represents an item to be rendered along with its image URL
 */
export interface RenderableItem {
    item: CanvasItem;
    imageUrl: string;
}

/**
 * Represents a position on the grid with an associated image URL
 */
export interface GridImageReference {
    position: Position;
    imageUrl: string;
}

/**
 * Result structure for buffer rendering operations
 */
export interface BufferRenderResult {
    renderableItems: RenderableItem[];
    emptyPositions: Position[];
}

/**
 * Result structure for batch rendering operations
 */
export interface BatchRenderResult {
    imageReferences: GridImageReference[];
    emptyPositions: Position[];
}
