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

export interface DebugModeToggleRequestDto {
    readonly channelId: string;
    readonly enabled: boolean;
}

export interface DebugModeToggleResponseDto {
    readonly success: boolean;
    readonly debugModeEnabled?: boolean;
}

export interface DebugModeChangedEventDto {
    readonly channelId: string;
    readonly debugModeEnabled: boolean;
}

export enum DebugModeEventType {
    ToggleDebugMode = 'TOGGLE_DEBUG_MODE',
    DebugModeChanged = 'DEBUG_MODE_CHANGED',
}

export interface DebugModeEventMap {
    [DebugModeEventType.ToggleDebugMode]: DebugModeToggleRequestDto | DebugModeToggleResponseDto;
    [DebugModeEventType.DebugModeChanged]: DebugModeChangedEventDto;
}
