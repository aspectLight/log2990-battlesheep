import { WaitingRoomError } from '@app/enums/session.enum';

export const GAME_ACCESS_CODE_CONFIG = {
    feedbackDurationMs: 2000,
    length: 4,
    pattern: /^\d{4}$/,
} as const;

export const SESSION_JOIN_ERROR_MESSAGES = {
    unexpected: 'Une erreur inattendue est survenue. Veuillez réessayer',
    defaultFailure: 'Échec de la connexion à la session. Veuillez réessayer',
    roomFull: 'La session est complète. Veuillez essayer une autre session.',
    roomEnded: "Cette session a été terminée par l'hôte.",
    roomDisabled: "Cette session n'est plus disponible.",
} as const;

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

export const GAME_DISCONNECTED_MESSAGES = {
    title: 'Jeu Déconnecté',
    message: 'Vous avez été déconnecté du jeu car la page a été rafraîchie.',
} as const;
