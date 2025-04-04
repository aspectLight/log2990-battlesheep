/**
 * @interface CombatState
 * @description Current state of a combat between two players
 */
export interface CombatState {
    /** @property ID of the channel where combat is taking place */
    channelId: string;
    /** @property ID of the player who initiated combat */
    attackerId: string;
    /** @property ID of the player being attacked */
    defenderId: string;
    /** @property Remaining evasion attempts per player */
    evasionAttemptsLeft: Record<string, number>;
    /** @property Current turn of the combat */
    combatTurn: CombatTurn;
}

export interface CombatTurn {
    /** @property ID of the player who attacks first */
    currentAttackerId: string;
    /** @property Duration of the current turn in seconds */
    turnDuration: number;
    /** @property Remaining turn time in seconds */
    turnTimeRemaining: number;
    /** @property Indicates whether an action has been performed this turn */
    hasPerformedAction?: boolean;
}

/**
 * @interface CombatRegistry
 * @description Lookup table for all active combat sessions
 */
export interface CombatRegistry {
    /** @property Map of combat states using a combined key format "channelId:attackerId:defenderId" */
    [combatKey: string]: CombatState;
}
