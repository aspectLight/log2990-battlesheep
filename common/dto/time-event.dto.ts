export interface TimerUpdateEventDto {
    readonly channelId: string;
    readonly timeRemaining: number;
}

export enum TimerEvent {
    Updated = 'timer:updated',
}

export type TimerEventMap = {
    [TimerEvent.Updated]: TimerUpdateEventDto;
};
