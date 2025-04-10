import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { ConfettiComponent } from '@app/components/confetti/confetti.component';
import { NOTIFICATION_CONTEXT_CLASSES, NOTIFICATION_ICONS } from '@app/constants/notification.constants';
import { KeyboardKey } from '@app/enums/gameplay.enum';
import { NotificationContextType } from '@app/enums/notification.enum';
import { NotificationMessage } from '@app/interfaces/ui/notification.interface';
import { NotificationService } from '@app/services/notification/notification.service';

@Component({
    selector: 'app-notification-dialog',
    imports: [CommonModule, ConfettiComponent],
    templateUrl: './notification-dialog.component.html',
    styleUrl: './notification-dialog.component.scss',
})
export class NotificationDialogComponent {
    readonly notification = computed(() => this.notificationService.notification());
    readonly notificationContextType = NotificationContextType;
    readonly keyboardKey = KeyboardKey;

    private readonly notificationService = inject(NotificationService);

    getHeaderIcon(notificationData: NotificationMessage): string {
        const contextType = notificationData.confirmable ? NotificationContextType.Confirmation : notificationData.contextType;
        return contextType ? NOTIFICATION_ICONS[contextType] ?? '' : '';
    }

    getContextClass(contextType: NotificationContextType | null | undefined): string {
        return contextType ? NOTIFICATION_CONTEXT_CLASSES[contextType] ?? '' : '';
    }

    handleOverlayClick(notificationData: NotificationMessage): void {
        if (notificationData.dismissable && !notificationData.confirmable) {
            this.dismissNotification();
        }
    }

    handleOverlayKeydown(event: KeyboardEvent, notificationData: NotificationMessage): void {
        if (notificationData.dismissable && !notificationData.confirmable && event.key === this.keyboardKey.Escape) {
            this.dismissNotification();
        }
    }

    dismissNotification(): void {
        this.notificationService.clearNotification();
    }

    confirmAction(): void {
        this.notificationService.confirmAction();
    }

    cancelAction(): void {
        this.notificationService.cancelAction();
    }

    isVictoryNotification(): boolean {
        const currentNotification = this.notification();
        return currentNotification?.contextType === NotificationContextType.Victory;
    }
}
