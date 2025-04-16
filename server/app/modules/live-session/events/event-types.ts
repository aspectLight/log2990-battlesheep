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

export enum GameTurnEventType {
    CurrentPlayerChanged = 'CURRENT_PLAYER_CHANGED',
    NextPlayerChanged = 'NEXT_PLAYER_CHANGED',
}

export enum GameStateEventType {
    GameEnded = 'GAME_ENDED',
    AdminRoleTransferred = 'ADMIN_ROLE_TRANSFERRED',
    GameSessionInitialized = 'GAME_SESSION_INITIALIZED',
}

export enum PlayerEventType {
    PositionUpdated = 'PLAYER_POSITION_UPDATED',
    MovementCompleted = 'PLAYER_MOVEMENT_COMPLETED',
    AttributeUpdated = 'PLAYER_ATTRIBUTE_UPDATED',
    ActionsPerRoundChanged = 'PLAYER_ACTIONS_PER_ROUND_CHANGED',
    InventoryFull = 'PLAYER_INVENTORY_FULL',
    InventoryChoice = 'PLAYER_INVENTORY_CHOICE',
    ItemPickup = 'PLAYER_ITEM_PICKUP',
    ItemDrop = 'PLAYER_ITEM_REMOVED',
}

export enum PlayerAbandonmentType {
    PlayerAbandoned = 'PLAYER_ABANDONED',
}

export enum PositionUpdateType {
    CombatRespawn = 'COMBAT_RESPAWN',
    Movement = 'MOVEMENT',
}

export enum WorldGridEventType {
    BoardChanged = 'BOARD_CHANGED',
}

export enum BoardChangeOperation {
    Added = 'ADDED',
    Removed = 'REMOVED',
    Changed = 'CHANGED',
}

export enum MessageEventType {
    Message = 'MESSAGE',
}

export enum RoomEventType {
    RoomLockChanged = 'ROOM_LOCK_CHANGED',
}

export enum GameplayActionEventType {
    AvailableActionsUpdated = 'AVAILABLE_ACTIONS_UPDATED',
    ActionPerformed = 'ACTION_PERFORMED',
}

export enum CombatEventType {
    TurnChanged = 'COMBAT_TURN_CHANGED',
    AttackSuccess = 'COMBAT_ATTACK_SUCCESS',
    AttackMiss = 'COMBAT_ATTACK_MISS',
    EvasionSuccess = 'COMBAT_EVASION_SUCCESS',
    EvasionFailure = 'COMBAT_EVASION_FAILURE',
    CombatEnded = 'COMBAT_ENDED',
    CombatWinsUpdated = 'COMBAT_WINS_UPDATED',
}

export enum CombatEndReasonType {
    PlayerVictory = 'PLAYER_VICTORY',
    PlayerEvasion = 'PLAYER_EVASION',
    PlayerAbandonment = 'PLAYER_ABANDONMENT',
}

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
