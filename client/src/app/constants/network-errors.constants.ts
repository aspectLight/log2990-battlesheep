import { RoomFailureReason } from '@common/dtos/room-event.dto';

/**
 * Error messages for server-side room failures
 */
export const SERVER_ERROR_MESSAGES = {
    [RoomFailureReason.RoomNotFound]: "La session avec ce code n'existe pas. Vérifiez le code et réessayez.",
    [RoomFailureReason.RoomFull]: 'La session est pleine. Veuillez rejoindre une autre session.',
    [RoomFailureReason.RoomLocked]: "La session est verrouillée et n'accepte plus de nouveaux joueurs.",
    [RoomFailureReason.PlayerAlreadyInRoom]: 'Vous êtes déjà dans cette session.',
    [RoomFailureReason.NotAdmin]: "Vous n'avez pas les droits d'administrateur pour cette action.",
    [RoomFailureReason.ServerError]: 'Une erreur serveur est survenue. Veuillez réessayer plus tard.',
    [RoomFailureReason.GameAlreadyStarted]: 'La partie a déjà commencé. Vous ne pouvez plus rejoindre cette session.',
} as const;

/**
 * Error messages for socket connection issues
 */
export const CONNECTION_ERROR_MESSAGES = {
    connectionFailure: 'Impossible de se connecter au serveur.',
} as const;

/**
 * Socket error message templates
 */
export const SOCKET_ERRORS = {
    connectionFailure: 'Failed to connect to server',
    eventProcessingError: (event: string, error: unknown): string => `Failed to process ${event} event: ${error}`,
} as const;

/**
 * Detailed socket error message templates
 */
export const SOCKET_ERROR_MESSAGES = {
    processFailure: (event: string, error: unknown) => `Failed to process ${event} event: ${error}`,
    eventFailure: (event: string, error: unknown) => `Socket event '${event}' failed: ${error}`,
} as const;
