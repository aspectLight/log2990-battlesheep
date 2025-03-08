import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, OnDestroy, OnInit, Signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { NotificationDialogComponent } from '@app/directives/components/common/notification-dialog/notification-dialog.component';
import { AccessCodeDisplayComponent } from '@app/directives/components/waiting-room/access-code-display/access-code-display.component';
import { WaitingRoomPlayerListComponent } from '@app/directives/components/waiting-room/waiting-room-player-list/waiting-room-player-list.component';
import { HasRoleDirective } from '@app/directives/structural/has-role.directive';
import { ParticipantSessionService } from '@app/services/game/participant-session.service';
import { GameSessionService } from '@app/services/game/session/game-session.service';
import { NotificationNavigationService } from '@app/services/notification/notification.service';
import { UserRoleService } from '@app/services/user/user-role.service';
import { WaitingRoomService } from '@app/services/waiting-room/waiting-room.service';
import { ROUTES } from '@app/shared/constants/routes.constants';
import { RoomEndReason } from '@common/dto/events/waiting-room-events';
import { catchError, firstValueFrom, Observable, of } from 'rxjs';

const STORAGE_KEYS = {
    pageVisited: 'waiting_room_visited',
} as const;

const STORAGE_VALUES = {
    visited: 'true',
} as const;

const ERROR_MESSAGES = {
    title: 'Erreur de connexion',
    message: "Erreur lors de la déconnexion de la salle d'attente. Vous allez être redirigé.",
} as const;

@Component({
    selector: 'app-waiting-room-page',
    imports: [CommonModule, WaitingRoomPlayerListComponent, AccessCodeDisplayComponent, HasRoleDirective, NotificationDialogComponent],
    templateUrl: './waiting-room-page.component.html',
    styleUrl: './waiting-room-page.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
    standalone: true,
})
export class WaitingRoomPageComponent implements OnInit, OnDestroy {
    readonly isCreator: Signal<boolean>;

    private readonly waitingRoomService = inject(WaitingRoomService);
    private readonly notificationService = inject(NotificationNavigationService);
    private readonly userRoleService = inject(UserRoleService);
    private readonly gameSessionService = inject(GameSessionService);
    private readonly participantSessionService = inject(ParticipantSessionService);
    private readonly router = inject(Router);
    private readonly destroyRef = inject(DestroyRef);
    private readonly roomEndedEffect;

    constructor() {
        this.isCreator = computed(() => this.userRoleService.isCreator());
        this.roomEndedEffect = this.createRoomEndedEffect();
    }

    ngOnInit(): void {
        if (this.userRoleService.isParticipant()) {
            this.setupParticipantSession();
        }

        this.handlePageInitialization();
    }

    ngOnDestroy(): void {
        this.roomEndedEffect.destroy();
    }

    private createRoomEndedEffect() {
        return effect(() => {
            const roomEndReason = this.waitingRoomService.roomEnded();
            if (roomEndReason) {
                this.handleRoomEnded(roomEndReason);
            }
        });
    }

    private handleRoomEnded(roomEndReason: RoomEndReason): void {
        this.removePageVisitedFlag();
        this.notificationService.showRoomEndedNotificationAndNavigate(roomEndReason, ROUTES.home);
    }

    private setupParticipantSession(): void {
        this.participantSessionService.syncGameIdWithAccessCode();

        if (!this.gameSessionService.getGameId()) {
            this.handleMissingGameId();
        }
    }

    private handleMissingGameId(): void {
        const accessCode = this.gameSessionService.getAccessCode();
        if (accessCode) {
            this.gameSessionService.setGameId(accessCode);
        } else {
            this.navigateToJoinSession();
        }
    }

    private navigateToJoinSession(): void {
        this.router.navigate([ROUTES.joinSession]);
    }

    private handlePageInitialization(): void {
        if (this.isPageRefreshed()) {
            this.handlePageRefresh();
        } else {
            this.markPageAsVisited();
        }
    }

    private isPageRefreshed(): boolean {
        return sessionStorage.getItem(STORAGE_KEYS.pageVisited) === STORAGE_VALUES.visited;
    }

    private markPageAsVisited(): void {
        sessionStorage.setItem(STORAGE_KEYS.pageVisited, STORAGE_VALUES.visited);
    }

    private removePageVisitedFlag(): void {
        sessionStorage.removeItem(STORAGE_KEYS.pageVisited);
    }

    private async handlePageRefresh(): Promise<void> {
        this.removePageVisitedFlag();
        await this.leaveRoomAndNavigateHome();
    }

    private async leaveRoomAndNavigateHome(): Promise<void> {
        try {
            await firstValueFrom(this.getLeaveRoomSafeObservable());
        } catch (error) {
            this.handleLeaveRoomError();
        } finally {
            this.navigateToHome();
        }
    }

    private getLeaveRoomSafeObservable(): Observable<unknown> {
        return this.waitingRoomService.leaveRoom().pipe(
            takeUntilDestroyed(this.destroyRef),
            catchError(() => {
                this.handleLeaveRoomError();
                return of(null);
            }),
        );
    }

    private handleLeaveRoomError(): void {
        this.notificationService.showErrorAndNavigate(ERROR_MESSAGES.title, ERROR_MESSAGES.message, ROUTES.home);
    }

    private navigateToHome(): void {
        this.router.navigate([ROUTES.home]);
    }
}
