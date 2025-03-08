import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { NotificationService } from '@app/services/notification/notification.service';

@Component({
    selector: 'app-notification-modal',
    standalone: true,
    imports: [CommonModule],
    template: `
        @if (notificationService.notification(); as notification) {
        <div class="notification-overlay" [class.modal]="notification.modal" (click)="notification.dismissable ? dismissNotification() : null">
            <div class="notification-container" [class]="'notification-type-' + notification.type" (click)="$event.stopPropagation()">
                <div class="notification-header">
                    <h3>{{ notification.title }}</h3>
                </div>
                <div class="notification-body">
                    <p>{{ notification.message }}</p>
                </div>
                <div class="notification-footer">
                    @if (notification.dismissable) {
                    <button class="dismiss-button" (click)="dismissNotification()">Fermer</button>
                    }
                </div>
            </div>
        </div>
        }
    `,
    styles: [
        `
            .notification-overlay {
                position: fixed;
                top: 0;
                left: 0;
                width: 100%;
                height: 100%;
                background-color: rgba(0, 0, 0, 0.5);
                display: flex;
                justify-content: center;
                align-items: center;
                z-index: 1000;
            }

            .notification-container {
                background-color: white;
                border-radius: 8px;
                box-shadow: 0 2px 10px rgba(0, 0, 0, 0.2);
                width: 90%;
                max-width: 500px;
                overflow: hidden;
            }

            .notification-header {
                padding: 15px 20px;
                border-bottom: 1px solid #eee;
            }

            .notification-header h3 {
                margin: 0;
                font-size: 18px;
            }

            .notification-body {
                padding: 20px;
            }

            .notification-footer {
                padding: 15px 20px;
                display: flex;
                justify-content: flex-end;
                border-top: 1px solid #eee;
            }

            .dismiss-button {
                padding: 8px 16px;
                background-color: #4a90e2;
                color: white;
                border: none;
                border-radius: 4px;
                cursor: pointer;
                font-size: 14px;
            }

            .dismiss-button:hover {
                background-color: #3a7bc8;
            }

            .notification-type-warning {
                border-top: 4px solid #f5a623;
            }

            .notification-type-error {
                border-top: 4px solid #d0021b;
            }

            .notification-type-info {
                border-top: 4px solid #4a90e2;
            }
        `,
    ],
})
export class NotificationModalComponent {
    readonly notificationService = inject(NotificationService);

    dismissNotification(): void {
        this.notificationService.clearNotification();
    }
}
