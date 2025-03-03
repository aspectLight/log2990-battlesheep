import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { Position } from '@common/interfaces/position.interface';

export interface CanvasTile {
    type: TileType;
    position: Position;
    doorState?: DoorState;
}

export interface CanvasItem {
    position: Position;
    type: ItemType;
}
