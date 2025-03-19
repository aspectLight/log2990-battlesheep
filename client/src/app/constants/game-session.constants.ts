/**
 * Waiting room error types
 */
export enum WaitingRoomError {
    RoomNotFound = 'RoomNotFound',
    StartGameFailed = 'StartGameFailed',
    ConnectionLost = 'ConnectionLost',
    InvalidState = 'InvalidState',
    PlayerKicked = 'PlayerKicked',
    RoomClosed = 'RoomClosed',
    NotEnoughPlayers = 'NotEnoughPlayers',
    TooManyPlayers = 'TooManyPlayers',
}
/**
 * Access code configuration and validation
 */
export const GAME_ACCESS_CODE_CONFIG = {
    feedbackDurationMs: 2000,
    length: 4,
    pattern: /^\d{4}$/,
} as const;

/**
 * Access code validation error messages
 */
export const ACCESS_CODE_VALIDATION_ERRORS = {
    required: 'Access code is required',
    pattern: 'Access code must contain only 4 digits',
    maxLength: 'Access code must be 4 digits',
} as const;

/**
 * Join session error messages
 */
export const SESSION_JOIN_ERROR_MESSAGES = {
    unexpected: 'An unexpected error occurred. Please try again',
    defaultFailure: 'Failed to join session. Please try again',
    roomFull: 'The session is full. Please try another session.',
    roomEnded: 'This session has been ended by the host.',
    roomDisabled: 'This session is no longer available.',
} as const;

/**
 * Waiting room error messages by error type
 */
export const WAITING_ROOM_MESSAGES = {
    errors: {
        [WaitingRoomError.RoomNotFound]: {
            title: 'Erreur de connexion',
            message: "La salle n'a pas été trouvée. Vous allez être redirigé.",
        },
        [WaitingRoomError.StartGameFailed]: {
            title: 'Erreur de démarrage',
            message: 'Le démarrage de la partie a échoué. Vous allez être redirigé.',
        },
        [WaitingRoomError.ConnectionLost]: {
            title: 'Erreur de connexion',
            message: 'La connexion a été perdue. Vous allez être redirigé.',
        },
        [WaitingRoomError.InvalidState]: {
            title: 'État invalide',
            message: "L'état de la salle est invalide. Vous allez être redirigé.",
        },
        [WaitingRoomError.PlayerKicked]: {
            title: 'Vous avez été expulsé',
            message: "Vous avez été expulsé de la salle par l'hôte. Vous allez être redirigé.",
        },
        [WaitingRoomError.RoomClosed]: {
            title: 'Salle fermée',
            message: "L'hôte a fermé la salle. Vous allez être redirigé.",
        },
        [WaitingRoomError.NotEnoughPlayers]: {
            title: 'Pas assez de joueurs',
            message: "Vous avez besoin d'au moins 2 joueurs pour démarrer la partie.",
        },
        [WaitingRoomError.TooManyPlayers]: {
            title: 'Trop de joueurs',
            message: 'La taille de jeu sélectionnée a une limite de joueurs qui a été dépassée.',
        },
    },
} as const;

/**
 * Messages displayed when a game is disconnected due to page refresh
 */
export const GAME_DISCONNECTED_MESSAGES = {
    title: 'Game Disconnected',
    message: 'You were disconnected from the game because the page was refreshed.',
} as const;
