import { BoardElement } from '@app/modules/live-session/events/models/board-element.model';
import { BoardChangeOperation, WorldGridEventType } from '@app/modules/live-session/events/types/board.event-type';

export interface BoardChangedEvent {
    readonly type: WorldGridEventType.BoardChanged;
    readonly channelId: string;
    readonly operationType: BoardChangeOperation;
    readonly targetElement: BoardElement;
}

export interface WorldGridEventPayloadMap {
    [WorldGridEventType.BoardChanged]: BoardChangedEvent;
}
