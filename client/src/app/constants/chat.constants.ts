export const CHAT_ROOM_TIME_LOCALE = 'fr-FR';

export const CHAT_ROOM_TIME_FORMAT_OPTIONS = {
    hour: '2-digit',
    minute: '2-digit',
} as const;

export const MAX_MESSAGE_LENGTH = 200;

export const CHAT_ROOM_MESSAGES = {
    userAlone: 'Vous êtes actuellement seul dans la salle de discussion.',
    alreadyDeliveredPrefix: 'Message déjà délivré: ',
} as const;

export const MESSAGE_ID_CONFIG = {
    radix: 36,
    length: 9,
} as const;

export const UNKNOWN_PLAYER_NAME = 'Inconnu';
