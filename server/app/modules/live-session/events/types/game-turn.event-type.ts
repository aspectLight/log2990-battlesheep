export enum GameTurnEventType {
    CurrentPlayerChanged = 'CURRENT_PLAYER_CHANGED',
    NextPlayerChanged = 'NEXT_PLAYER_CHANGED',
}

export enum TurnTransitionReason {
    Abandonment = 'ABANDONMENT',
    Forwarded = 'FORWARDED',
}
