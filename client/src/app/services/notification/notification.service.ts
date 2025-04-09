import { Injectable, signal } from '@angular/core';
import { NotificationMessage } from '@app/interfaces/ui/notification.interface';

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
