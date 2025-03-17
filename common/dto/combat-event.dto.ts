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

export enum CombatSocketEvent {
    Initialize = 'player:combat:initialize',
    Completed = 'player:combat:completed',
    Response = 'combat:response',
}

export interface CombatInitializeRequestDto {
    readonly defenderId: string;
    readonly channelId: string;
}

export interface CombatInitializeResponseDto {
    readonly status: CombatResponseStatus;
    readonly defenderId?: string;
}

export interface CombatCompletedEventDto {
    readonly channelId: string;
    readonly winnerId: string;
    readonly loserId: string;
}

export enum CombatResponseStatus {
    Success = 'SUCCESS',
    ServerError = 'SERVER_ERROR',
    SamePlayerError = 'SAME_PLAYER_ERROR',
    PlayerNotFound = 'PLAYER_NOT_FOUND',
    PlayerAbandoned = 'PLAYER_ABANDONED',
    SessionNotFound = 'SESSION_NOT_FOUND',
    PlayerNoActions = 'PLAYER_NO_ACTIONS',
}

export type CombatSocketEventMap = {
    [CombatSocketEvent.Initialize]: CombatInitializeRequestDto;
    [CombatSocketEvent.Completed]: CombatCompletedEventDto;
    [CombatSocketEvent.Response]: CombatInitializeResponseDto;
};
