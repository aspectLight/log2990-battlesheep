/**
 * Game state error types
 */
export enum GameError {
    NotFound = 'NOT_FOUND',
    NotVisible = 'NOT_VISIBLE',
    VisibilityConflict = 'VISIBILITY_CONFLICT',
    Error = 'ERROR',
}

/**
 * Page modes for game edition
 */
export enum GameEditionPageMode {
    Creating = 'creating',
    Editing = 'editing',
}

/**
 * Dice types for game mechanics
 */
export enum DiceTypeOverview {
    None = 'none',
    D4 = 'd4',
    D6 = 'd6',
    Unknown = 'unknown',
}

/**
 * Mouse button identifiers
 */
export enum MouseButton {
    Left = 0,
    Right = 2,
}

/**
 * Start game error message types
 */
export enum StartGameErrorMessages {
    Default = 'Failed to start game. Please try again.',
    NotAdmin = 'Only the admin can start the game.',
    NotEnoughPlayers = 'At least 2 players are required to start a game.',
    Unexpected = 'An unexpected error occurred. Please try again.',
    Generic = 'Failed to create game. Please try again later.',
}

export enum PlayerMovementState {
    Idle = 'IDLE',
    Moving = 'MOVING',
}

/**
 * Keyboard shortcuts for debug mode
 */
export enum DebugKeys {
    ToggleDebugMode = 'd',
}
