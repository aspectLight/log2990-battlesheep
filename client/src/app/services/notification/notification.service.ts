import { inject, Injectable, signal } from '@angular/core';
import { Router } from '@angular/router';
import { RoomEndReason } from '@common/dto/events';

// Constants for notification timing
const NOTIFICATION_DISPLAY_DELAY_MS = 100;
const SAFETY_TIMEOUT_MS = 10000; // 10 seconds timeout for safety cleanup
const FORCED_NAVIGATION_DELAY_MS = 3000; // 3 seconds delay for forced navigation

export interface NotificationMessage {
    type: 'info' | 'success' | 'warning' | 'error';
    title: string;
    message: string;
    dismissable: boolean;
    modal?: boolean;
}

/**
 * Service to manage notifications throughout the application
 */
@Injectable({
    providedIn: 'root',
})
export class NotificationService {
    // Public readonly signal for the current notification
    readonly notification = signal<NotificationMessage | null>(null);

    /**
     * Show a notification
     */
    showNotification(notification: NotificationMessage): void {
        this.notification.set(notification);
    }

    /**
     * Clear the current notification
     */
    clearNotification(): void {
        this.notification.set(null);
    }

    /**
     * Show a notification when a room has ended
     * @param reason The reason why the room ended
     */
    showRoomEndedNotification(reason: RoomEndReason): void {
        let message = '';

        switch (reason) {
            case RoomEndReason.AdminLeft:
                message = "La session a été fermée car l'administrateur a quitté la salle d'attente.";
                break;
            case RoomEndReason.PlayerRemoved:
                message = "Vous avez été retiré de la salle d'attente par l'administrateur.";
                break;
            case RoomEndReason.RoomFull:
                message = "La salle d'attente est complète. Vous ne pouvez pas y accéder.";
                break;
            case RoomEndReason.RoomDisabled:
                message = "La salle d'attente n'est plus disponible.";
                break;
            default:
                message = "Cette session n'est plus disponible.";
                break;
        }

        this.showNotification({
            type: 'warning',
            title: 'Session terminée',
            message,
            dismissable: true,
            modal: true,
        });
    }
}

/**
 * Service to enhance the notification service with navigation capabilities.
 * Adds methods to show a notification and navigate to a specified route after dismissal.
 */
@Injectable({
    providedIn: 'root',
})
export class NotificationNavigationService {
    private readonly notificationService = inject(NotificationService);
    private readonly router = inject(Router);

    /**
     * Shows an error notification and navigates to the specified route when dismissed
     */
    showErrorAndNavigate(title: string, message: string, targetRoute: string): void {
        this.showNotificationAndNavigate(
            {
                type: 'error',
                title,
                message,
                dismissable: true,
                modal: true,
            },
            targetRoute,
        );
    }

    /**
     * Shows a warning notification and navigates to the specified route when dismissed
     */
    showWarningAndNavigate(title: string, message: string, targetRoute: string): void {
        this.showNotificationAndNavigate(
            {
                type: 'warning',
                title,
                message,
                dismissable: true,
                modal: true,
            },
            targetRoute,
        );
    }

    /**
     * Shows a room ended notification and navigates to the specified route when dismissed
     * @param reason The reason why the room ended
     * @param targetRoute The route to navigate to after the notification is dismissed
     */
    showRoomEndedNotificationAndNavigate(reason: RoomEndReason, targetRoute: string): void {
        let message = '';

        switch (reason) {
            case RoomEndReason.AdminLeft:
                message = "La session a été fermée car l'administrateur a quitté la salle d'attente.";
                break;
            case RoomEndReason.PlayerRemoved:
                message = "Vous avez été retiré de la salle d'attente par l'administrateur.";
                break;
            case RoomEndReason.RoomFull:
                message = "La salle d'attente est complète. Vous ne pouvez pas y accéder.";
                break;
            case RoomEndReason.RoomDisabled:
                message = "La salle d'attente n'est plus disponible.";
                break;
            default:
                message = "Cette session n'est plus disponible.";
                break;
        }

        // Log the notification for debugging
        // eslint-disable-next-line no-console
        console.log(`[NotificationService] Showing room ended notification: ${reason}`);

        this.showNotificationAndNavigate(
            {
                type: 'warning',
                title: 'Session terminée',
                message,
                dismissable: true,
                modal: true,
            },
            targetRoute,
        );
    }

    /**
     * Shows a notification and navigates to the specified route when the notification is dismissed
     */
    private showNotificationAndNavigate(notification: NotificationMessage, targetRoute: string): void {
        // Show the notification first
        this.notificationService.showNotification(notification);

        // For special case of player removal, ensure navigation happens in parallel
        // so the user gets redirected even if they don't dismiss the notification
        if (notification.message.includes('Vous avez été retiré')) {
            // eslint-disable-next-line no-console
            console.log('[NotificationService] Critical notification - forcing navigation after delay');

            // Force navigation after a short delay to ensure notification is seen
            setTimeout(() => {
                this.router.navigate([targetRoute]);
            }, FORCED_NAVIGATION_DELAY_MS);
        }

        // Set up navigation to happen when notification is dismissed
        this.setupNavigationAfterNotificationDismiss(targetRoute);
    }

    /**
     * Sets up navigation to occur after the notification is dismissed
     */
    private setupNavigationAfterNotificationDismiss(targetRoute: string): void {
        // Allow time for the notification to appear
        setTimeout(() => {
            // We'll use notificationChanges to detect when the notification is dismissed
            const intervalId = setInterval(() => {
                const currentNotification = this.notificationService.notification();

                // If the notification is null (dismissed), navigate and clear the interval
                if (currentNotification === null) {
                    clearInterval(intervalId);
                    this.router.navigate([targetRoute]);
                }
            }, NOTIFICATION_DISPLAY_DELAY_MS);

            // Safety cleanup: clear the interval after 10 seconds to avoid memory leaks
            setTimeout(() => clearInterval(intervalId), SAFETY_TIMEOUT_MS);
        }, NOTIFICATION_DISPLAY_DELAY_MS);
    }
}

// ... existing code ...
