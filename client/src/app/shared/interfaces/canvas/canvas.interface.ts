import { Position } from '@app/shared/interfaces/common/position.interface';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';

export interface CanvasTile {
    type: TileType;
    position: Position;
    doorState?: DoorState;
}

export interface CanvasItem {
    position: Position;
    type: ItemType;
}
