import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { GridCoordinate } from './coordinates.model';

/**
 * @interface WorldObject
 * @description Interactive object placed on the game map
 */
export interface WorldObject {
    /** @property Location on the game grid */
    position: GridCoordinate;
    /** @property Category of item */
    type: ItemType;
}

/**
 * @interface TerrainTile
 * @description Base tile on the game map
 */
export interface TerrainTile {
    /** @property Location on the game grid */
    position: GridCoordinate;
    /** @property Category of terrain */
    type: TileType;
    /** @property State of the door (if applicable) */
    doorState?: DoorState;
}

/**
 * @interface WorldMap
 * @description Complete game world representation
 */
export interface WorldMap {
    /** @property Dimensions of the map */
    size: GameSize;
    /** @property Grid of terrain tiles */
    terrain: TerrainTile[][];
    /** @property Collection of interactive objects */
    objects: WorldObject[];
}
