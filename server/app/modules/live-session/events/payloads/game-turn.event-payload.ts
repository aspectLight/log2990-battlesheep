import { GameTurnEventType } from '@app/modules/live-session/events/types/game-turn.event-type';

export interface CurrentPlayerChangedEvent {
    readonly type: GameTurnEventType.CurrentPlayerChanged;
    readonly channelId: string;
    readonly playerId: string;
}

export interface NextPlayerChangedEvent {
    readonly type: GameTurnEventType.NextPlayerChanged;
    readonly channelId: string;
    readonly playerId: string;
}

export interface TurnEventPayloadMap {
    [GameTurnEventType.CurrentPlayerChanged]: CurrentPlayerChangedEvent;
    [GameTurnEventType.NextPlayerChanged]: NextPlayerChangedEvent;
}
