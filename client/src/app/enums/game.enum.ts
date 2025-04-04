export enum GameError {
    NotFound = 'NOT_FOUND',
    NotVisible = 'NOT_VISIBLE',
    VisibilityConflict = 'VISIBILITY_CONFLICT',
    Error = 'ERROR',
}

export enum GameEditionPageMode {
    Creating = 'creating',
    Editing = 'editing',
}

export enum DiceTypeOverview {
    None = 'none',
    D4 = 'd4',
    D6 = 'd6',
    Unknown = 'unknown',
}

export enum MouseButton {
    Left = 0,
    Right = 2,
}

export enum PlayerMovementState {
    Idle = 'IDLE',
    Moving = 'MOVING',
}

export enum KeyboardKey {
    D = 'd',
}

export enum CommunicationTab {
    Chat = 'chat',
    Journal = 'journal',
}
