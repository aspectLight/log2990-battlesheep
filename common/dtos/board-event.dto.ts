import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';

export interface GridCoordinateDto {
    readonly row: number;
    readonly col: number;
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
    readonly playerId: string;
}

export enum WorldGridEvent {
    GridUpdated = 'world:grid:boardUpdated',
}

export type WorldSocketEventMap = {
    [WorldGridEvent.GridUpdated]: BoardUpdatedEventDto;
};
