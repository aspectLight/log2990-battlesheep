import { Injectable, inject } from '@angular/core';
import { NotificationNavigationService } from '@app/services/notification/notification.service';
import { UserRoleService } from '@app/services/user/user-role.service';
import { ROUTES } from '@app/shared/constants/routes.constants';
import { RoomEndReason } from '@common/dto/events';
import { Observable, filter, tap } from 'rxjs';
import { JoinGameService, RoomWatchStatus } from './join-game.service';

const SESSION_ENDED_TITLE = 'Session terminée';
const SESSION_ENDED_MESSAGES = {
    [RoomEndReason.AdminLeft]: "La session a été fermée car l'administrateur a quitté la salle d'attente.",
    default: "Cette session n'est plus disponible.",
};

const SESSION_FULL_NOTIFICATION = {
    title: 'Session complète',
    message: 'La session est complète. Veuillez rejoindre une autre session.',
};

@Injectable({
    providedIn: 'root',
})
export class RoomStatusMonitorService {
    private readonly joinGameService = inject(JoinGameService);
    private readonly notificationNavigationService = inject(NotificationNavigationService);
    private readonly userRoleService = inject(UserRoleService);
    private isTransitioningToWaitingRoom = false;

    startMonitoring(accessCode: string | null, onMissingAccessCode: () => void): Observable<RoomWatchStatus> {
        if (!accessCode) {
            onMissingAccessCode();
            return new Observable<RoomWatchStatus>();
        }

        this.joinGameService.watchRoom(accessCode).subscribe();

        return this.joinGameService.roomStatus$.pipe(
            filter((status): status is RoomWatchStatus => status !== null),
            tap((status) => this.handleRoomStatusUpdate(status)),
        );
    }

    stopMonitoring(): void {
        this.joinGameService.stopWatching();
    }

    setTransitioningToWaitingRoom(isTransitioning: boolean): void {
        this.isTransitioningToWaitingRoom = isTransitioning;
    }

    private handleRoomStatusUpdate(status: RoomWatchStatus): void {
        const targetRoute = this.getTargetRoute();

        if (!status.isActive) {
            this.handleInactiveRoom(status.reason, targetRoute);
        } else if (status.isFull && !this.isTransitioningToWaitingRoom) {
            // Only handle the full room notification if not actively transitioning to waiting room
            this.handleFullRoom(targetRoute);
        }
    }

    private handleInactiveRoom(reason: RoomEndReason | undefined, targetRoute: string): void {
        const message = reason === RoomEndReason.AdminLeft ? SESSION_ENDED_MESSAGES[RoomEndReason.AdminLeft] : SESSION_ENDED_MESSAGES.default;

        this.notificationNavigationService.showWarningAndNavigate(SESSION_ENDED_TITLE, message, targetRoute);
    }

    private handleFullRoom(targetRoute: string): void {
        this.notificationNavigationService.showWarningAndNavigate(SESSION_FULL_NOTIFICATION.title, SESSION_FULL_NOTIFICATION.message, targetRoute);
    }

    private getTargetRoute(): string {
        return this.userRoleService.isCreator() ? ROUTES.games : ROUTES.joinSession;
    }
}
