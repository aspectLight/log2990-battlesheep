import { Avatar } from '@common/enums/avatar.enum';

/**
 * Represents the current state of combat between two players
 */
export interface CombatState {
    /** ID of the channel where combat is taking place */
    channelId: string;
    /** ID of the player who initiated combat */
    attackerId: string;
    /** ID of the player being attacked */
    defenderId: string;
    /** ID of the player whose turn it is */
    currentAttackerId: string;
    /** Duration of the current turn in seconds */
    turnDuration: number;
    /** Remaining turn time in seconds */
    turnTimeRemaining: number;
    /** Remaining evasion attempts per player */
    evasionAttemptsLeft: {
        [playerId: string]: number;
    };
}

/**
 * Available combat actions a player can perform
 */
export enum CombatAction {
    Attack = 'ATTACK',
    Evade = 'EVADE',
}

/**
 * Basic player information needed for combat UI
 * This is derived from the full Player model in the game service
 */
export interface CombatParticipant {
    id: string;
    name: string;
    avatar: Avatar;
    health: number;
    maxHealth: number;
}
