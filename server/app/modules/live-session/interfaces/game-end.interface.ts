import { GameEndReason } from '@common/dtos/game-event.dto';

export interface GameEndContext {
    readonly channelId: string;
    readonly winnerId: string;
    readonly reason: GameEndReason;
}

export interface GameEndedEvent {
    readonly channelId: string;
}

export interface GameSessionParticipant {
    readonly id: string;
    readonly hasAbandoned: boolean;
}
