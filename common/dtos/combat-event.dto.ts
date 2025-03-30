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
    Initialized = 'player:combat:initialized',
    Completed = 'player:combat:completed',
    Turn = 'player:combat:turn',
    Action = 'player:combat:action',
    ActionCompleted = 'player:combat:action:completed',
    TimerUpdate = 'player:combat:timer:update',
}

export enum CombatEndReasonType {
    PlayerVictory = 'PLAYER_VICTORY',
    PlayerEvasion = 'PLAYER_EVASION',
    PlayerAbandonment = 'PLAYER_ABANDONMENT',
}

export interface CombatInitializedEventDto {
    readonly channelId: string;
    readonly attackerId: string;
    readonly defenderId: string;
    readonly currentAttackerId: string;
    readonly turnTimeRemaining: number;
    readonly turnDuration: number;
    readonly evasionAttemptsLeft: Record<string, number>;
}

export interface CombatCompletedEventDto {
    readonly channelId: string;
    readonly winnerId: string;
    readonly loserId: string;
    readonly endReason: CombatEndReasonType;
}

export enum CombatAction {
    Attack = 'ATTACK',
    Evade = 'EVADE',
}

export interface CombatTurnEventDto {
    readonly channelId: string;
    readonly attackerId: string;
    readonly defenderId: string;
    readonly currentAttackerId: string;
    readonly turnTimeRemaining: number;
    readonly turnDuration: number;
    readonly evasionAttemptsLeft: Record<string, number>;
}

export interface CombatActionRequestDto {
    readonly action: CombatAction;
    readonly channelId: string;
    readonly playerId: string;
}

export interface CombatActionCompletedEventDto {
    readonly channelId: string;
    readonly attackerId: string;
    readonly defenderId: string;
    readonly actionTaken: CombatAction;
    readonly isSuccessful: boolean;
}

export interface CombatTimerUpdateDto {
    readonly channelId: string;
    readonly turnTimeRemaining: number;
}

export type CombatSocketEventMap = {
    [CombatSocketEvent.Initialized]: CombatInitializedEventDto;
    [CombatSocketEvent.Completed]: CombatCompletedEventDto;
    [CombatSocketEvent.Turn]: CombatTurnEventDto;
    [CombatSocketEvent.Action]: CombatActionRequestDto;
    [CombatSocketEvent.ActionCompleted]: CombatActionCompletedEventDto;
    [CombatSocketEvent.TimerUpdate]: CombatTimerUpdateDto;
};
