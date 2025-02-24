import { ItemType } from '@shared/enums/item.enum';
import { DoorState, TileType } from '@shared/enums/tile.enum';
import { Position } from './position.interface';

export interface CanvasTile {
    type: TileType;
    position: Position;
    doorState?: DoorState; // Only used for doors, includes open/closed state
}

export interface CanvasItem {
    position: Position;
    type: ItemType;
}
