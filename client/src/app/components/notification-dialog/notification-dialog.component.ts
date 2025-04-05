import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { ConfettiComponent } from '@app/components/confetti/confetti.component';
import { NotificationContextType } from '@app/enums/notification.enum';
import { NotificationService } from '@app/services/notification/notification.service';

@Component({
    selector: 'app-notification-dialog',
    imports: [CommonModule, ConfettiComponent],
    templateUrl: './notification-dialog.component.html',
    styleUrl: './notification-dialog.component.scss',
})
export class NotificationDialogComponent {
    readonly notificationService = inject(NotificationService);
    readonly notificationContextType = NotificationContextType;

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
        const notification = this.notificationService.notification();
        return notification?.contextType === NotificationContextType.Victory;
    }
}
