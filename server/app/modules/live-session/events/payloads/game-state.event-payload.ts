import { GameStateEventType } from '@app/modules/live-session/events/types/game-state.event-type';

export interface GameEndedEvent {
    readonly type: GameStateEventType.GameEnded;
    readonly channelId: string;
}

export interface GameStateEventPayloadMap {
    [GameStateEventType.GameEnded]: GameEndedEvent;
}
