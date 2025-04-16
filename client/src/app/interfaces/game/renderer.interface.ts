import { Position } from '@app/interfaces/core/coordinate.interface';
import { CanvasItem } from '@app/interfaces/game/item.interface';

export interface RenderableItem {
    item: CanvasItem;
    imageUrl: string;
}

export interface GridImageReference {
    position: Position;
    imageUrl: string;
}

export interface BufferRenderResult {
    renderableItems: RenderableItem[];
    emptyPositions: Position[];
}

export interface BatchRenderResult {
    imageReferences: GridImageReference[];
    emptyPositions: Position[];
}
