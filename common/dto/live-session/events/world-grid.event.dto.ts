import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';

/**
 * @interface GridCoordinate
 * @description Represents a position on the game grid
 */
export interface GridCoordinate {
    /** @property Row position in the grid */
    row: number;
    /** @property Column position in the grid */
    col: number;
}

export interface BoardElement {
    readonly position: GridCoordinate;
    readonly itemType?: ItemType;
    readonly tileType?: TileType;
}

export enum WorldGridEventType {
    BoardChanged = 'BOARD_CHANGED',
}

export enum BoardChangeOperation {
    Added = 'ADDED',
    Removed = 'REMOVED',
    Changed = 'CHANGED',
}

export enum BoardElementType {
    Item = 'ITEM',
    Tile = 'TILE',
}

/**
 * Event DTO for board updates
 *
 * Represents an update to the game board that needs to be communicated to clients.
 * Contains information about what changed on the board and where.
 */
export interface BoardUpdatedEventDto {
    /**
     * Unique identifier for the channel/room where the game is taking place
     */
    readonly channelId: string;

    /**
     * The type of operation being performed on the board
     * (e.g., add, remove, update)
     */
    readonly operationType: BoardChangeOperation;

    /**
     * The board element that has been modified
     * Contains position and state information
     */
    readonly targetElement: BoardElement;
}
