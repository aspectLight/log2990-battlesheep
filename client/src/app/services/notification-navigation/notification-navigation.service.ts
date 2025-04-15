import { inject, Injectable } from '@angular/core';
import { Router } from '@angular/router';
import {
    ERROR_NOTIFICATION_CONFIG,
    NOTIFICATION_TEXT,
    NOTIFICATION_TIMING,
    ROOM_ENDED_MESSAGES,
    ROOM_ENDED_NOTIFICATION_CONFIG,
    WARNING_NOTIFICATION_CONFIG,
} from '@app/constants/notification.constants';
import { NotificationContextType } from '@app/enums/notification.enum';
import { NotificationMessage } from '@app/interfaces/ui/notification.interface';
import { NotificationService } from '@app/services/notification/notification.service';
import { RoomEndReason, RoomFailureReason } from '@common/dtos/room-event.dto';

@Injectable({
    providedIn: 'root',
})
export class NotificationNavigationService {
    private readonly notificationService = inject(NotificationService);
    private readonly router = inject(Router);

    showErrorAndNavigate(title: string, message: string, targetRoute: string, contextType?: NotificationContextType): void {
        this.showNotificationAndNavigate(
            {
                ...ERROR_NOTIFICATION_CONFIG,
                title,
                message,
                contextType: contextType ?? null,
            },
            targetRoute,
        );
    }

    showWarningAndNavigate(title: string, message: string, targetRoute: string, contextType?: NotificationContextType): void {
        this.showNotificationAndNavigate(
            {
                ...WARNING_NOTIFICATION_CONFIG,
                title,
                message,
                contextType: contextType ?? null,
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
                contextType: NotificationContextType.Room,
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
