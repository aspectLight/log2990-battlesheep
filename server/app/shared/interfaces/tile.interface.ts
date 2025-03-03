import { DoorState, TileType } from '@common/enums/tile.enum';
import { Position } from '@common/interfaces/position.interface';

export interface Tile {
    type: TileType;
    position: Position;
    doorState?: DoorState;
}
