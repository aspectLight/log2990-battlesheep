/**
 * This file contains all interfaces, enums, and type mappings related to game events.
 * We prefer keeping all event-related types in a single centralized file for easier
 * understanding and maintenance of our event system, rather than separating DTOs and
 * enums into different files. This approach makes it simpler to understand the entire
 * event flow without switching between multiple files.
 *
 * If this file becomes too large to maintain effectively, we may consider splitting
 * it into more focused modules.
 */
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
