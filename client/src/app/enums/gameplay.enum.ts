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

/**
 * DisabledReason and ActionPanelState enums contain similar values because they represent related concepts:
 * - DisabledReason: Used to track WHY actions are disabled in the game (more granular with additional states like ActionInProgress and None)
 * - ActionPanelState: Represents the current state of the action panel UI component, determining what is displayed to the player
 *
 * They share common states (NotYourTurn, NoActionsRemaining, etc.) because the UI state often directly reflects
 * the reason actions are disabled, but each serves a distinct purpose in the codebase.
 */
export enum ActionPanelState {
    PlayerMoving = 'playerMoving',
    NotYourTurn = 'notYourTurn',
    NoActionsRemaining = 'noActionsRemaining',
    ActionsAvailable = 'actionsAvailable',
    TurnTransition = 'turnTransition',
}
