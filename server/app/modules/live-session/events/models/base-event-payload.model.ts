import { GameEventType } from '@app/modules/live-session/events/event-payload-map.interface';

export interface BaseEventPayload {
    readonly type: GameEventType;
    readonly channelId: string;
}
