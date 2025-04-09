import { MouseButton } from '@app/enums/game.enum';
import { CanvasItem } from '@app/interfaces/game/item.interface';
import { Position } from './coordinate.interface';

export interface IdentifiableObject {
    id: string;
}

export interface BaseMessageInfo {
    id: string;
    timestamp: Date;
}

export interface BaseContentMessage extends BaseMessageInfo {
    content: string;
}

export interface BaseInfo {
    name: string;
    description: string;
}

export interface BasePositioned {
    position: Position;
}

export interface DragState {
    isMouseDown: boolean;
    lastPosition: Position | null;
    selectedItem: CanvasItem | null;
    button: MouseButton | null;
    itemId?: string;
}

export interface DragDataTransfer {
    dataType: string;
    data: string;
}
