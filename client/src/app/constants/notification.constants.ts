import { NotificationContextType, NotificationType } from '@app/enums/notification.enum';
import { NotificationMessage } from '@app/interfaces/ui/notification.interface';
import { RoomEndReason, RoomFailureReason } from '@common/dtos/room-event.dto';

export const NOTIFICATION_TIMING = {
    displayDelay: 100,
    safetyTimeout: 10000,
    forcedNavigationDelay: 3000,
    combatCompletionTimeout: 3000,
    notificationRenderDelay: 100,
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
    contextType: NotificationContextType.Room,
} as const;

export const PLAYER_NOTIFICATIONS = {
    confirmRemoval: (playerName: string): NotificationMessage => ({
        type: NotificationType.Warning,
        title: 'Confirmation',
        message: `Êtes-vous sûr de vouloir expulser ${playerName} de la salle d'attente?`,
        dismissable: true,
        confirmable: true,
        confirmText: 'Expulser',
        cancelText: 'Annuler',
        contextType: NotificationContextType.Admin,
    }),
    removalError: (playerName: string): NotificationMessage => ({
        type: NotificationType.Error,
        title: 'Erreur',
        message: `Impossible de retirer ${playerName} de la salle d'attente.`,
        dismissable: true,
        contextType: NotificationContextType.Admin,
    }),
    serverError: (): NotificationMessage => ({
        type: NotificationType.Error,
        title: 'Erreur de serveur',
        message: 'Une erreur est survenue lors de la tentative de retrait du joueur.',
        dismissable: true,
        contextType: NotificationContextType.Admin,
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
        contextType: NotificationContextType.Room,
    },
    failedLockRoom: {
        title: 'Échec du verrouillage de la salle',
        message: "L'opération n'a pas pu être effectuée",
        contextType: NotificationContextType.Room,
    },
    toggleError: {
        title: 'Erreur',
        message: 'Échec de la modification du statut de verrouillage de la salle',
        contextType: NotificationContextType.Room,
    },
    leaveError: {
        title: 'Erreur',
        message: 'Échec de la sortie de la salle',
        contextType: NotificationContextType.Room,
    },
    roomNotLocked: {
        title: 'Salle non verrouillée',
        message: 'Veuillez verrouiller la salle avant de commencer le jeu',
        contextType: NotificationContextType.Room,
    },
    pageRefreshed: {
        title: 'Page actualisée',
        message: "Vous avez été redirigé car la page de la salle d'attente a été actualisée.",
        contextType: NotificationContextType.Room,
    },
};

export const CHARACTER_CREATION_NOTIFICATIONS = {
    pageRefreshed: {
        type: NotificationType.Warning,
        title: 'Page Actualisée',
        message: 'Vous avez été redirigé car la page de création de personnage a été actualisée.',
        dismissable: true,
        contextType: NotificationContextType.Character,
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
        contextType: NotificationContextType.Game,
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
        contextType: NotificationContextType.Admin,
    },
    confirmReset: {
        type: NotificationType.Warning,
        title: 'Réinitialiser le jeu',
        message: 'Êtes-vous sûr de vouloir réinitialiser le jeu ? Toutes les modifications non enregistrées seront perdues.',
        dismissable: true,
        confirmable: true,
        confirmText: 'Réinitialiser',
        cancelText: 'Annuler',
        contextType: NotificationContextType.Game,
    },
    confirmNavigateBack: {
        type: NotificationType.Warning,
        title: 'Quitter la page',
        message: 'Êtes-vous sûr de vouloir quitter cette page? Les modifications non sauvegardées seront perdues.',
        dismissable: true,
        confirmable: true,
        confirmText: 'Quitter',
        cancelText: 'Annuler',
        contextType: NotificationContextType.Game,
    },
} as const;

export const NOTIFICATION_TIMEOUT_MS = 5000;

export const NOTIFICATION_ICONS: Record<NotificationContextType, string> = {
    [NotificationContextType.Victory]: '🏆',
    [NotificationContextType.Defeat]: '💀',
    [NotificationContextType.Combat]: '⚔️',
    [NotificationContextType.Room]: '🚪',
    [NotificationContextType.Character]: '👤',
    [NotificationContextType.Admin]: '🛡️',
    [NotificationContextType.Game]: '🎮',
    [NotificationContextType.Confirmation]: '❓',
};

export const NOTIFICATION_CONTEXT_CLASSES: Partial<Record<NotificationContextType, string>> = {
    [NotificationContextType.Combat]: 'notification-context-combat',
    [NotificationContextType.Room]: 'notification-context-room',
    [NotificationContextType.Character]: 'notification-context-character',
    [NotificationContextType.Admin]: 'notification-context-admin',
    [NotificationContextType.Game]: 'notification-context-game',
    [NotificationContextType.Victory]: 'notification-context-victory',
    [NotificationContextType.Defeat]: 'notification-context-defeat',
};

export const COMBAT_NOTIFICATION = {
    victory: {
        type: NotificationType.Success,
        title: 'Victoire !',
        message: 'Vous avez gagné le combat !',
        dismissable: true,
        contextType: NotificationContextType.Victory,
    },
    defeat: {
        type: NotificationType.Info,
        title: 'Défaite !',
        message: 'Vous avez perdu le combat !',
        dismissable: true,
        contextType: NotificationContextType.Defeat,
    },
    evasionSuccess: {
        type: NotificationType.Success,
        title: 'Fuite réussie !',
        message: 'Vous vous êtes échappé du combat !',
        dismissable: true,
        contextType: NotificationContextType.Combat,
    },
    evasionOpponent: {
        type: NotificationType.Info,
        title: 'Adversaire enfui !',
        message: "Votre adversaire s'est enfui du combat !",
        dismissable: true,
        contextType: NotificationContextType.Combat,
    },
    abandonment: {
        type: NotificationType.Info,
        title: 'Combat terminé',
        message: 'Combat terminé suite à un abandon.',
        dismissable: true,
        contextType: NotificationContextType.Combat,
    },
} as const;
