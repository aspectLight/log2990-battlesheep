import { BasePositioned } from '@app/interfaces/core/base.interface';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { WorldObject } from './game-state.interface';

export interface TerrainTile {
    type: TileType;
    doorState?: DoorState;
}

export interface CanvasTile extends BasePositioned {
    type: TileType;
    doorState?: DoorState;
}

export interface TileValueMap {
    readonly [TileType.Ice]: number;
    readonly [TileType.Grass]: number;
    readonly [TileType.Door]: number;
    readonly [TileType.Water]: number;
    readonly [TileType.Wall]: number;
}

export interface TerrainContext {
    terrain: TerrainTile[][];
    objects: WorldObject[];
    objectMap?: Map<string, WorldObject>;
}
