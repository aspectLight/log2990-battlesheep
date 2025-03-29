import { DoorState, TileType } from '@common/enums/tile.enum';
import { GridCoordinate } from './coordinates.model';

export interface TerrainTile {
    type: TileType;
    doorState?: DoorState;
}

export interface WorldObject {
    position: GridCoordinate;
    type: string;
}
