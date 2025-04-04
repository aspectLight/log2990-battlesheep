import { NotificationType } from '@app/enums/connection.enum';
import { NotificationMessage } from '@app/interfaces/session.interface';
import { RoomEndReason, RoomFailureReason } from '@common/dtos/room-event.dto';

export const NOTIFICATION_TIMING = {
    displayDelay: 100,
    safetyTimeout: 10000,
    forcedNavigationDelay: 3000,
} as const;

export const NOTIFICATION_TEXT = {
    roomEndedTitle: 'Session terminée',
    removedByAdmin: "Vous avez été retiré de la salle d'attente par l'administrateur.",
} as const;

export const ROOM_ENDED_MESSAGES: {
    [key in RoomEndReason | RoomFailureReason | 'default']?: string;
} = {
    [RoomEndReason.HostLeft]: "La session a été fermée car l'administrateur a quitté la salle d'attente.",
    [RoomFailureReason.RoomFull]: "La salle d'attente est complète. Vous ne pouvez pas y accéder.",
    [RoomFailureReason.GameAlreadyStarted]: 'Cette partie a déjà démarré. Vous ne pouvez plus y accéder.',
    default: "Cette session n'est plus disponible.",
} as const;

export const DEFAULT_NOTIFICATION_CONFIG = {
    dismissable: true,
    modal: true,
} as const;

export const ERROR_NOTIFICATION_CONFIG = {
    ...DEFAULT_NOTIFICATION_CONFIG,
    type: NotificationType.Error,
} as const;

export const WARNING_NOTIFICATION_CONFIG = {
    ...DEFAULT_NOTIFICATION_CONFIG,
    type: NotificationType.Warning,
} as const;

export const ROOM_ENDED_NOTIFICATION_CONFIG = {
    ...WARNING_NOTIFICATION_CONFIG,
    title: NOTIFICATION_TEXT.roomEndedTitle,
} as const;

export const PLAYER_NOTIFICATIONS = {
    playerRemoved: (playerName: string): NotificationMessage => ({
        type: NotificationType.Success,
        title: 'Joueur retiré',
        message: `${playerName} a été retiré de la salle d'attente.`,
        dismissable: true,
    }),
    removalError: (playerName: string): NotificationMessage => ({
        type: NotificationType.Error,
        title: 'Erreur',
        message: `Impossible de retirer ${playerName} de la salle d'attente.`,
        dismissable: true,
    }),
    serverError: (): NotificationMessage => ({
        type: NotificationType.Error,
        title: 'Erreur de serveur',
        message: 'Une erreur est survenue lors de la tentative de retrait du joueur.',
        dismissable: true,
    }),
} as const;

export const NEXT_PLAYER_NOTIFICATION_INTERVAL = {
    minValue: 0,
    maxValue: 3,
} as const;

export const WAITING_ROOM_NOTIFICATIONS = {
    failedUnlockRoom: {
        title: 'Échec du déverrouillage de la salle',
        message: "L'opération n'a pas pu être effectuée",
    },
    failedLockRoom: {
        title: 'Échec du verrouillage de la salle',
        message: "L'opération n'a pas pu être effectuée",
    },
    toggleError: {
        title: 'Erreur',
        message: 'Échec de la modification du statut de verrouillage de la salle',
    },
    leaveError: {
        title: 'Erreur',
        message: 'Échec de la sortie de la salle',
    },
    roomNotLocked: {
        title: 'Salle non verrouillée',
        message: 'Veuillez verrouiller la salle avant de commencer le jeu',
    },
    pageRefreshed: {
        title: 'Page actualisée',
        message: "Vous avez été redirigé car la page de la salle d'attente a été actualisée.",
    },
};

export const CHARACTER_CREATION_NOTIFICATIONS = {
    pageRefreshed: {
        type: NotificationType.Warning,
        title: 'Page Actualisée',
        message: 'Vous avez été redirigé car la page de création de personnage a été actualisée.',
        dismissable: true,
    },
} as const;

export const GAME_ACTION_NOTIFICATIONS = {
    confirmAbandon: {
        type: NotificationType.Warning,
        title: "Confirmer l'abandon",
        message: 'Êtes-vous sûr de vouloir abandonner la partie ? Cette action est irréversible.',
        dismissable: true,
        confirmable: true,
        confirmText: 'Abandonner',
        cancelText: 'Annuler',
    },
} as const;

export const GAME_ADMIN_NOTIFICATIONS = {
    confirmDelete: {
        type: NotificationType.Warning,
        title: 'Supprimer le jeu',
        message: "Êtes-vous sûr de vouloir supprimer ce jeu ? Cette action n'est pas réversible.",
        modal: true,
        dismissable: false,
        confirmable: true,
        confirmText: 'Supprimer',
        cancelText: 'Annuler',
    },
} as const;

export const NOTIFICATION_TIMEOUT_MS = 5000;
