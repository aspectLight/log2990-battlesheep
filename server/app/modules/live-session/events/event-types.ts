/**
 * This file contains all event type enumerations used in the live session system.
 *
 * We kept these event type enums in the events folder rather than moving them to a
 * separate enum folder to maintain cohesion with their related event payloads. This
 * approach ensures that developers can easily navigate between event types and their
 * corresponding payload structures without switching contexts.
 *
 * Keeping event types close to their implementations also facilitates better
 * understanding of the event system as a whole, as the relationship between event
 * types and their handling is more apparent.
 */

/**
 * Timer-related event types
 */
export enum TimerEventType {
    TimerExpired = 'TIMER_EXPIRED',
    TimerUpdated = 'TIMER_UPDATED',
    InternalTimerReset = 'INTERNAL_TIMER_RESET',
    TimerInitialized = 'TIMER_INITIALIZED',
    TimerStop = 'TIMER_STOP',
    TimerPaused = 'TIMER_PAUSED',
    TimerResumed = 'TIMER_RESUMED',
    CombatTurnEnd = 'COMBAT_TURN_END',
    CombatTimerUpdate = 'COMBAT_TIMER_UPDATE',
    CombatTimerExpired = 'COMBAT_TIMER_EXPIRED',
}

/**
 * Game turn management event types
 */
export enum GameTurnEventType {
    CurrentPlayerChanged = 'CURRENT_PLAYER_CHANGED',
    NextPlayerChanged = 'NEXT_PLAYER_CHANGED',
}

/**
 * Game state management event types
 */
export enum GameStateEventType {
    GameEnded = 'GAME_ENDED',
    AdminRoleTransferred = 'ADMIN_ROLE_TRANSFERRED',
}

/**
 * Player-related event types
 */
export enum PlayerEventType {
    PositionUpdated = 'PLAYER_POSITION_UPDATED',
    MovementCompleted = 'PLAYER_MOVEMENT_COMPLETED',
    AttributeUpdated = 'PLAYER_ATTRIBUTE_UPDATED',
    ActionsPerRoundChanged = 'PLAYER_ACTIONS_PER_ROUND_CHANGED',
}

/**
 * Player abandonment event types
 */
export enum PlayerAbandonmentType {
    PlayerAbandoned = 'PLAYER_ABANDONED',
}

/**
 * Position update types
 */
export enum PositionUpdateType {
    CombatRespawn = 'COMBAT_RESPAWN',
    Movement = 'MOVEMENT',
}

/**
 * World grid event types
 */
export enum WorldGridEventType {
    BoardChanged = 'BOARD_CHANGED',
}

/**
 * Board change operation types
 */
export enum BoardChangeOperation {
    Added = 'ADDED',
    Removed = 'REMOVED',
    Changed = 'CHANGED',
}

/**
 * Message event types
 */
export enum MessageEventType {
    Message = 'MESSAGE',
}

/**
 * Room management event types
 */
export enum RoomEventType {
    RoomLockChanged = 'ROOM_LOCK_CHANGED',
}

/**
 * Gameplay action event types
 */
export enum GameplayActionEventType {
    AvailableActionsUpdated = 'GameplayActionEventType.AvailableActionsUpdated',
}

/**
 * Combat event types
 */
export enum CombatEventType {
    TurnChanged = 'COMBAT_TURN_CHANGED',
    AttackSuccess = 'COMBAT_ATTACK_SUCCESS',
    AttackMiss = 'COMBAT_ATTACK_MISS',
    EvasionSuccess = 'COMBAT_EVASION_SUCCESS',
    EvasionFailure = 'COMBAT_EVASION_FAILURE',
    CombatEnded = 'COMBAT_ENDED',
}

/**
 * Combat end reason types
 */
export enum CombatEndReasonType {
    PlayerVictory = 'PLAYER_VICTORY',
    PlayerEvasion = 'PLAYER_EVASION',
    PlayerAbandonment = 'PLAYER_ABANDONMENT',
}

/**
 * Unified game event type for the event bus
 */
export type GameEventType =
    | TimerEventType
    | GameTurnEventType
    | GameStateEventType
    | PlayerEventType
    | WorldGridEventType
    | PlayerAbandonmentType
    | RoomEventType
    | GameplayActionEventType
    | CombatEventType;
