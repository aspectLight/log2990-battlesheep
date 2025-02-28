import { DoorState, TileType } from '@app/shared/enums/tile.enum';
import { Position } from './position.interface';

export interface Tile {
    type: TileType;
    position: Position;
    doorState?: DoorState;
    isWalkable: boolean;
    movementCost: number;
}
