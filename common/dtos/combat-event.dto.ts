export enum CombatSocketEvent {
    Initialized = 'player:combat:initialized',
    Completed = 'player:combat:completed',
    Turn = 'player:combat:turn',
    Action = 'player:combat:action',
    ActionCompleted = 'player:combat:action:completed',
    TimerUpdate = 'player:combat:timer:update',
    EvasionAttemptsUpdated = 'player:combat:evasion:updated',
    CombatWinsUpdated = 'player:combat:wins:updated',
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
    readonly winnerId?: string;
    readonly loserId?: string;
    readonly endReason: CombatEndReasonType;
    readonly attackerId: string;
    readonly defenderId: string;
}

export enum CombatAction {
    Attack = 'ATTACK',
    Evade = 'EVADE',
}

export enum CombatActionType {
    Manual = 'MANUAL',
    Automatic = 'AUTOMATIC',
}

export interface CombatWinsUpdatedDto {
    readonly channelId: string;
    readonly playerId: string;
    readonly newValue: number;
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
    readonly actionType: CombatActionType;
    readonly attackerRoll?: {
        readonly value: number;
        readonly sides: number;
    };
    readonly defenderRoll?: {
        readonly value: number;
        readonly sides: number;
    };
    readonly attackerTotal?: number;
    readonly defenderTotal?: number;
}

export interface CombatTimerUpdateDto {
    readonly channelId: string;
    readonly turnTimeRemaining: number;
}

export interface CombatEvasionAttemptsUpdatedDto {
    readonly channelId: string;
    readonly attackerId: string;
    readonly defenderId: string;
    readonly evasionAttemptsLeft: Record<string, number>;
    readonly playerId: string;
}

export type CombatSocketEventMap = {
    [CombatSocketEvent.Initialized]: CombatInitializedEventDto;
    [CombatSocketEvent.Completed]: CombatCompletedEventDto;
    [CombatSocketEvent.Turn]: CombatTurnEventDto;
    [CombatSocketEvent.Action]: CombatActionRequestDto;
    [CombatSocketEvent.ActionCompleted]: CombatActionCompletedEventDto;
    [CombatSocketEvent.TimerUpdate]: CombatTimerUpdateDto;
    [CombatSocketEvent.EvasionAttemptsUpdated]: CombatEvasionAttemptsUpdatedDto;
    [CombatSocketEvent.CombatWinsUpdated]: CombatWinsUpdatedDto;
};
