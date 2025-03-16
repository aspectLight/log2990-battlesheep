import { TimerEventType } from '@app/modules/live-session/events/types/timer.event-type';

export interface TimerExpiredEvent {
    readonly type: TimerEventType.TimerExpired;
    readonly channelId: string;
}

export interface TimerUpdatedEvent {
    readonly type: TimerEventType.TimerUpdated;
    readonly channelId: string;
    readonly timeRemaining: number;
}

export interface InternalTimerResetEvent {
    readonly type: TimerEventType.InternalTimerReset;
    readonly channelId: string;
    readonly newTime?: number;
}

export interface TimerInitializedEvent {
    readonly type: TimerEventType.TimerInitialized;
    readonly channelId: string;
}

export interface TimerStopEvent {
    readonly type: TimerEventType.TimerStop;
    readonly channelId: string;
}

export interface TimerEventPayloadMap {
    [TimerEventType.TimerExpired]: TimerExpiredEvent;
    [TimerEventType.TimerUpdated]: TimerUpdatedEvent;
    [TimerEventType.InternalTimerReset]: InternalTimerResetEvent;
    [TimerEventType.TimerInitialized]: TimerInitializedEvent;
    [TimerEventType.TimerStop]: TimerStopEvent;
}
