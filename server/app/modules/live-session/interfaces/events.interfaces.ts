import { GameEndReason } from '@common/dtos/game-event.dto';

export interface EventSubscription {
    readonly unsubscribe: () => void;
}

export interface GameEndContext {
    readonly channelId: string;
    readonly winnerId: string;
    readonly reason: GameEndReason;
}

export interface GameEndedEvent {
    readonly channelId: string;
}
