import { inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import {
    ERROR_NOTIFICATION_CONFIG,
    NOTIFICATION_TEXT,
    NOTIFICATION_TIMING,
    ROOM_ENDED_MESSAGES,
    ROOM_ENDED_NOTIFICATION_CONFIG,
    WARNING_NOTIFICATION_CONFIG,
} from '@app/constants/notification.constants';
import { NotificationMessage } from '@app/interfaces/session.interface';
import { RoomEndReason, RoomFailureReason } from '@common/dto/room-event.dto';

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
        const isCriticalNotification = notification.message.includes(NOTIFICATION_TEXT.removedByAdmin);

        if (isCriticalNotification) {
            setTimeout(() => {
                this.router.navigate([targetRoute]);
            }, NOTIFICATION_TIMING.forcedNavigationDelay);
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
            }, NOTIFICATION_TIMING.displayDelay);

            setTimeout(() => clearInterval(intervalId), NOTIFICATION_TIMING.safetyTimeout);
        }, NOTIFICATION_TIMING.displayDelay);
    }
}
