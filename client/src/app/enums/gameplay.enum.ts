export enum DisabledReason {
    NotYourTurn = 'notYourTurn',
    NoActionsRemaining = 'noActionsRemaining',
    ActionInProgress = 'actionInProgress',
    PlayerMoving = 'playerMoving',
    TurnTransition = 'turnTransition',
    None = 'none',
}

export enum PlayerMovementState {
    Idle = 'IDLE',
    Moving = 'MOVING',
}

export enum KeyboardKey {
    D = 'd',
    Escape = 'Escape',
}

export enum ActionPanelState {
    PlayerMoving = 'playerMoving',
    NotYourTurn = 'notYourTurn',
    NoActionsRemaining = 'noActionsRemaining',
    ActionsAvailable = 'actionsAvailable',
    TurnTransition = 'turnTransition',
}
