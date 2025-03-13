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
    /** Error message for connection failure */
    connectionFailure: 'Impossible de se connecter au serveur.',
} as const;
