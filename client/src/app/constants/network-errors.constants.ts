import { RoomFailureReason } from '@common/dto/session/waiting-room.event-type';

/**
 * Error messages for server-side room failures
 */
export const SERVER_ERROR_MESSAGES = {
    [RoomFailureReason.RoomNotFound]: "La session avec ce code n'existe pas. Vérifiez le code et réessayez.",
    [RoomFailureReason.RoomFull]: 'La session est pleine. Veuillez rejoindre une autre session.',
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
