import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { NotificationService } from '@app/services/notification.service';

@Component({
    selector: 'app-notification-dialog',
    imports: [CommonModule],
    templateUrl: './notification-dialog.component.html',
    styleUrl: './notification-dialog.component.scss',
})
export class NotificationDialogComponent {
    readonly notificationService = inject(NotificationService);

    dismissNotification(): void {
        this.notificationService.clearNotification();
    }

    confirmAction(): void {
        this.notificationService.confirmAction();
    }

    cancelAction(): void {
        this.notificationService.cancelAction();
    }
}
