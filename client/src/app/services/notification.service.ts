import { Injectable, signal } from '@angular/core';
import { ROOM_ENDED_MESSAGES, ROOM_ENDED_NOTIFICATION_CONFIG } from '@app/constants/notification.constants';
import { NotificationMessage } from '@app/interfaces/session.interface';
import { RoomEndReason, RoomFailureReason } from '@common/dtos/room-event.dto';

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

    showConfirmation(notification: NotificationMessage, onConfirm: () => void, onCancel?: () => void): void {
        this.showNotification({
            ...notification,
            confirmable: true,
            onConfirm,
            onCancel: onCancel || (() => this.clearNotification()),
        });
    }

    confirmAction(): void {
        const currentNotification = this.notification();
        if (currentNotification?.onConfirm) {
            currentNotification.onConfirm();
        }
        this.clearNotification();
    }

    cancelAction(): void {
        const currentNotification = this.notification();
        if (currentNotification?.onCancel) {
            currentNotification.onCancel();
        }
        this.clearNotification();
    }
}
