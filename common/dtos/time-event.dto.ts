export interface TimerUpdateEventDto {
    readonly channelId: string;
    readonly timeRemaining: number;
}

export interface TimerPausedEventDto {
    readonly channelId: string;
    readonly timeRemaining: number;
}

export interface TimerResumedEventDto {
    readonly channelId: string;
    readonly timeRemaining: number;
}

export enum TimerEvent {
    Updated = 'timer:updated',
    Paused = 'timer:paused',
    Resumed = 'timer:resumed',
}

export type TimerEventMap = {
    [TimerEvent.Updated]: TimerUpdateEventDto;
    [TimerEvent.Paused]: TimerPausedEventDto;
    [TimerEvent.Resumed]: TimerResumedEventDto;
};
