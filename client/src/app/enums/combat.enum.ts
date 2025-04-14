export enum CombatAction {
    Attack = 'ATTACK',
    Evade = 'EVADE',
}

export enum CombatAnimationState {
    None = 'none',
    Attack = 'attack',
    Hurt = 'hurt',
    Evade = 'evade',
    Success = 'success',
}

export enum CommentaryMessageType {
    CombatStart = 'COMBAT_START',
    PlayerTurnStart = 'PLAYER_TURN_START',
    OpponentTurnStart = 'OPPONENT_TURN_START',
    PlayerAttackSuccess = 'PLAYER_ATTACK_SUCCESS',
    PlayerAttackFailure = 'PLAYER_ATTACK_FAILURE',
    OpponentAttackSuccess = 'OPPONENT_ATTACK_SUCCESS',
    OpponentAttackFailure = 'OPPONENT_ATTACK_FAILURE',
    PlayerEvadeSuccess = 'PLAYER_EVADE_SUCCESS',
    PlayerEvadeFailure = 'PLAYER_EVADE_FAILURE',
    OpponentEvadeSuccess = 'OPPONENT_EVADE_SUCCESS',
    OpponentEvadeFailure = 'OPPONENT_EVADE_FAILURE',
    PlayerVictory = 'PLAYER_VICTORY',
    PlayerDefeat = 'PLAYER_DEFEAT',
    CombatTimeout = 'COMBAT_TIMEOUT',
    PlayerEvasion = 'PLAYER_EVASION',
    OpponentEvasion = 'OPPONENT_EVASION',
    PlayerLowHealth = 'PLAYER_LOW_HEALTH',
    OpponentLowHealth = 'OPPONENT_LOW_HEALTH',
    StrategicAttack = 'STRATEGIC_ATTACK',
    StrategicEvade = 'STRATEGIC_EVADE',
    CriticalMoment = 'CRITICAL_MOMENT',
}

export enum CommentaryCategory {
    CombatStatus = 'COMBAT_STATUS',
    Turn = 'TURN',
    Action = 'ACTION',
    Health = 'HEALTH',
    Strategy = 'STRATEGY',
}

export enum CombatActor {
    Player = 'player',
    Opponent = 'opponent',
}
