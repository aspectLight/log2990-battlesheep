export const CHAT_ROOM_TIME_LOCALE = 'fr-FR';

export const CHAT_ROOM_TIME_FORMAT_OPTIONS = {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
} as const;

export const MAX_MESSAGE_LENGTH = 200;

export const CHAT_ROOM_MESSAGES = {
    userAlone: 'Vous êtes actuellement seul dans la salle de discussion.',
    alreadyDeliveredPrefix: 'Message déjà délivré: ',
};

export const MESSAGE_ID_CONFIG = {
    radix: 36,
    length: 9,
};

export const UNKNOWN_PLAYER_NAME = 'Inconnu';

export const MESSAGE_NEAR_LIMIT_THRESHOLD = 180;
