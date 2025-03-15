export enum PlayerEventType {
    PositionUpdated = 'PLAYER_POSITION_UPDATED',
    MovementCompleted = 'PLAYER_MOVEMENT_COMPLETED',
    AttributeUpdated = 'PLAYER_ATTRIBUTE_UPDATED',
}

export enum PlayerAbandonmentType {
    PlayerAbandoned = 'PLAYER_ABANDONED',
}

export enum PositionUpdateType {
    CombatRespawn = 'COMBAT_RESPAWN',
    Movement = 'MOVEMENT',
}
