import { Position } from '@app/shared/interfaces/common/position.interface';
import { DoorState, TileType } from '@common/enums/tile.enum';

export interface Tile {
    type: TileType;
    position: Position;
    doorState?: DoorState;
}
