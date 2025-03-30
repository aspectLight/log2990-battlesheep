import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { GameEventType } from './event-types';

export interface BaseEventPayload {
    readonly type: GameEventType;
    readonly channelId: string;
}

export interface BoardElement {
    readonly position: GridCoordinate;
    readonly itemType?: ItemType;
    readonly tileType?: TileType;
    readonly doorState?: DoorState;
}
