import { inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { RoomEndReason, RoomFailureReason } from '@common/dto';

export enum NotificationType {
    Info = 'info',
    Success = 'success',
    Warning = 'warning',
    Error = 'error',
}

const NOTIFICATION_DISPLAY_DELAY_MS = 100;
const SAFETY_TIMEOUT_MS = 10000;
const FORCED_NAVIGATION_DELAY_MS = 3000;

const ROOM_ENDED_TITLE = 'Session terminée';
const REMOVED_BY_ADMIN_TEXT = "Vous avez été retiré de la salle d'attente par l'administrateur.";

type RoomEndMessages = {
    [key in RoomEndReason | RoomFailureReason | 'default']?: string;
};

const ROOM_ENDED_MESSAGES: RoomEndMessages = {
    [RoomEndReason.HostLeft]: "La session a été fermée car l'administrateur a quitté la salle d'attente.",
    [RoomFailureReason.RoomFull]: "La salle d'attente est complète. Vous ne pouvez pas y accéder.",
    default: "Cette session n'est plus disponible.",
};

const DEFAULT_NOTIFICATION_CONFIG = {
    dismissable: true,
    modal: true,
};

const ERROR_NOTIFICATION_CONFIG = {
    ...DEFAULT_NOTIFICATION_CONFIG,
    type: NotificationType.Error,
};

const WARNING_NOTIFICATION_CONFIG = {
    ...DEFAULT_NOTIFICATION_CONFIG,
    type: NotificationType.Warning,
};

const ROOM_ENDED_NOTIFICATION_CONFIG = {
    ...WARNING_NOTIFICATION_CONFIG,
    title: ROOM_ENDED_TITLE,
};

export interface NotificationMessage {
    type: NotificationType;
    title: string;
    message: string;
    dismissable: boolean;
    modal?: boolean;
}

@Injectable({
    providedIn: 'root',
})
export class NotificationService {
    readonly notification = signal<NotificationMessage | null>(null);

    showNotification(notification: NotificationMessage): void {
        this.notification.set(notification);
    }

    clearNotification(): void {
        this.notification.set(null);
    }

    showRoomEndedNotification(reason: RoomEndReason | RoomFailureReason): void {
        const message = ROOM_ENDED_MESSAGES[reason] ?? ROOM_ENDED_MESSAGES.default;

        this.showNotification({
            ...ROOM_ENDED_NOTIFICATION_CONFIG,
            message: message ?? ROOM_ENDED_MESSAGES.default ?? '',
        });
    }
}

@Injectable({
    providedIn: 'root',
})
export class NotificationNavigationService {
    private readonly notificationService = inject(NotificationService);
    private readonly router = inject(Router);

    showErrorAndNavigate(title: string, message: string, targetRoute: string): void {
        this.showNotificationAndNavigate(
            {
                ...ERROR_NOTIFICATION_CONFIG,
                title,
                message,
            },
            targetRoute,
        );
    }

    showWarningAndNavigate(title: string, message: string, targetRoute: string): void {
        this.showNotificationAndNavigate(
            {
                ...WARNING_NOTIFICATION_CONFIG,
                title,
                message,
            },
            targetRoute,
        );
    }

    showRoomEndedNotificationAndNavigate(reason: RoomEndReason | RoomFailureReason, targetRoute: string): void {
        const message = ROOM_ENDED_MESSAGES[reason] ?? ROOM_ENDED_MESSAGES.default;

        this.showNotificationAndNavigate(
            {
                ...ROOM_ENDED_NOTIFICATION_CONFIG,
                message: message ?? ROOM_ENDED_MESSAGES.default ?? '',
            },
            targetRoute,
        );
    }

    private showNotificationAndNavigate(notification: NotificationMessage, targetRoute: string): void {
        this.notificationService.showNotification(notification);
        const isCriticalNotification = notification.message.includes(REMOVED_BY_ADMIN_TEXT);

        if (isCriticalNotification) {
            setTimeout(() => {
                this.router.navigate([targetRoute]);
            }, FORCED_NAVIGATION_DELAY_MS);
        }

        this.setupNavigationAfterNotificationDismiss(targetRoute);
    }

    private setupNavigationAfterNotificationDismiss(targetRoute: string): void {
        setTimeout(() => {
            const intervalId = setInterval(() => {
                const currentNotification = this.notificationService.notification();

                if (currentNotification === null) {
                    clearInterval(intervalId);
                    this.router.navigate([targetRoute]);
                }
            }, NOTIFICATION_DISPLAY_DELAY_MS);

            setTimeout(() => clearInterval(intervalId), SAFETY_TIMEOUT_MS);
        }, NOTIFICATION_DISPLAY_DELAY_MS);
    }
}
