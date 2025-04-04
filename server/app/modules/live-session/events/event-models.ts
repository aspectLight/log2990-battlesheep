import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { GameplayActionType } from '@common/dtos/gameplay-action.dto';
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

export interface GameplayAction {
    readonly type: GameplayActionType;
    readonly targetPosition: GridCoordinate;
}

export interface DiceRoll {
    readonly value: number;
    readonly sides: number;
}
