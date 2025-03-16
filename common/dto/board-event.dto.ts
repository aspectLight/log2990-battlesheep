import { ItemType } from '@common/enums/item.enum';
import { TileType } from '@common/enums/tile.enum';

export interface GridCoordinateDto {
    row: number;
    col: number;
}

export interface BoardElement {
    readonly position: GridCoordinateDto;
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
