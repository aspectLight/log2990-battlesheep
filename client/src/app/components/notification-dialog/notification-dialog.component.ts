import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { ConfettiComponent } from '@app/components/confetti/confetti.component';
import { KeyboardKey } from '@app/enums/gameplay.enum';
import { NotificationContextType } from '@app/enums/notification.enum';
import { NotificationMessage } from '@app/interfaces/ui/notification.interface';
import { NotificationService } from '@app/services/notification/notification.service';

const NOTIFICATION_ICONS: Record<NotificationContextType, string> = {
    [NotificationContextType.Victory]: '🏆',
    [NotificationContextType.Defeat]: '💀',
    [NotificationContextType.Combat]: '⚔️',
    [NotificationContextType.Room]: '🚪',
    [NotificationContextType.Character]: '👤',
    [NotificationContextType.Admin]: '🛡️',
    [NotificationContextType.Game]: '🎮',
    [NotificationContextType.Confirmation]: '❓',
};

const NOTIFICATION_CONTEXT_CLASSES: Partial<Record<NotificationContextType, string>> = {
    [NotificationContextType.Combat]: 'notification-context-combat',
    [NotificationContextType.Room]: 'notification-context-room',
    [NotificationContextType.Character]: 'notification-context-character',
    [NotificationContextType.Admin]: 'notification-context-admin',
    [NotificationContextType.Game]: 'notification-context-game',
    [NotificationContextType.Victory]: 'notification-context-victory',
    [NotificationContextType.Defeat]: 'notification-context-defeat',
};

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
