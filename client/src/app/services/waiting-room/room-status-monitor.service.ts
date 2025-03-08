import { Injectable, inject } from '@angular/core';
import { NotificationNavigationService } from '@app/services/notification/notification.service';
import { UserRoleService } from '@app/services/user/user-role.service';
import { ROUTES } from '@app/shared/constants/routes.constants';
import { RoomEndReason } from '@common/dto/events';
import { Observable, filter, tap } from 'rxjs';
import { JoinGameService, RoomWatchStatus } from './join-game.service';

/**
 * Service to monitor room status and handle navigation based on status changes
 */
@Injectable({
    providedIn: 'root',
})
export class RoomStatusMonitorService {
    private readonly joinGameService = inject(JoinGameService);
    private readonly notificationNavigationService = inject(NotificationNavigationService);
    private readonly userRoleService = inject(UserRoleService);

    /**
     * Start monitoring room status for a given access code
     * @param accessCode - The access code of the room to monitor
     * @param onMissingAccessCode - Callback for missing access code error handling
     * @returns Observable that emits room status updates
     */
    startMonitoring(accessCode: string | null, onMissingAccessCode: () => void): Observable<RoomWatchStatus> {
        if (!accessCode) {
            onMissingAccessCode();
            return new Observable<RoomWatchStatus>();
        }

        // Start watching the room
        this.joinGameService.watchRoom(accessCode).subscribe();

        // Return filtered room status updates
        return this.joinGameService.roomStatus$.pipe(
            filter((status): status is RoomWatchStatus => status !== null),
            tap((status) => this.handleRoomStatusUpdate(status)),
        );
    }

    /**
     * Stop monitoring room status
     */
    stopMonitoring(): void {
        this.joinGameService.stopWatching();
    }

    /**
     * Handle room status updates and navigate based on status
     */
    private handleRoomStatusUpdate(status: RoomWatchStatus): void {
        const targetRoute = this.getTargetRoute();

        if (!status.isActive) {
            const title = 'Session terminée';
            const message =
                status.reason === RoomEndReason.AdminLeft
                    ? "La session a été fermée car l'administrateur a quitté la salle d'attente."
                    : "Cette session n'est plus disponible.";

            this.notificationNavigationService.showWarningAndNavigate(title, message, targetRoute);
        } else if (status.isFull) {
            this.notificationNavigationService.showWarningAndNavigate(
                'Session complète',
                'La session est complète. Veuillez rejoindre une autre session.',
                targetRoute,
            );
        }
    }

    /**
     * Get the appropriate target route based on user role
     */
    private getTargetRoute(): string {
        return this.userRoleService.isCreator() ? ROUTES.games : ROUTES.joinSession;
    }
}
