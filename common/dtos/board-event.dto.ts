/**
 * This file contains all interfaces, enums, and type mappings related to game events.
 * We prefer keeping all event-related types in a single centralized file for easier
 * understanding and maintenance of our event system, rather than separating DTOs and
 * enums into different files. This approach makes it simpler to understand the entire
 * event flow without switching between multiple files.
 *
 * If this file becomes too large to maintain effectively, we may consider splitting
 * it into more focused modules.
 */

import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';

export interface GridCoordinateDto {
    row: number;
    col: number;
}

export interface BoardElement {
    readonly position: GridCoordinateDto;
    readonly itemType?: ItemType;
    readonly tileType?: TileType;
    readonly doorState?: DoorState;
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

export interface BoardUpdatedEventDto {
    readonly channelId: string;
    readonly operationType: BoardChangeOperation;
    readonly targetElement: BoardElement;
}

export enum WorldGridEvent {
    GridUpdated = 'world:grid:boardUpdated',
}

export type WorldSocketEventMap = {
    [WorldGridEvent.GridUpdated]: BoardUpdatedEventDto;
};
