/**
 * Error messages for connection issues
 */
export enum ConnectionErrorMessages {
    ConnectionIssue = 'Unable to create room: Connection issue detected',
}

/**
 * Error messages for game start issues
 */
export enum StartGameErrorMessages {
    Default = 'Failed to start game. Please try again.',
    NotAdmin = 'Only the admin can start the game.',
    NotEnoughPlayers = 'At least 2 players are required to start a game.',
    Unexpected = 'An unexpected error occurred. Please try again.',
    Generic = 'Failed to create game. Please try again later.',
}

/**
 * Error messages for form validation
 */
export enum ValidationErrorMessages {
    MaxLength = "Le code d'accès doit comporter 4 chiffres",
    Pattern = "Le code d'accès doit contenir uniquement des chiffres",
    Required = "Le code d'accès est requis",
}
