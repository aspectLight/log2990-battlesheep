import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, computed, DestroyRef, effect, inject, OnDestroy, OnInit, Signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { ROUTES } from '@app/constants/routes.constants';
import { AccessCodeDisplayComponent } from '@app/directives/components/access-code-display/access-code-display.component';
import { NotificationDialogComponent } from '@app/directives/components/notification-dialog/notification-dialog.component';
import { WaitingRoomPlayerListComponent } from '@app/directives/components/waiting-room-player-list/waiting-room-player-list.component';
import { HasRoleDirective } from '@app/directives/structural/has-role.directive';
import { NotificationNavigationService } from '@app/services/notification.service';
import { UserRoleService } from '@app/services/user-role.service';
import { WaitingRoomStateManagerService } from '@app/services/waiting-room-state-manager.service';
import { RoomEndReason } from '@common/dto/session/waiting-room.event-type';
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
    accessCodeMissing: "Code d'accès manquant. Veuillez rejoindre à nouveau la salle d'attente.",
    startGameFailed: 'Échec du démarrage',
} as const;

const NAVIGATION_DELAY_MS = 1500;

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
    readonly isStartingGame: Signal<boolean>;
    readonly gameStartError: Signal<string | null>;
    readonly isLoading: Signal<boolean>;

    private readonly waitingRoomService = inject(WaitingRoomStateManagerService);
    private readonly userRoleService = inject(UserRoleService);
    private readonly router = inject(Router);
    private readonly destroyRef = inject(DestroyRef);
    private readonly notificationService = inject(NotificationNavigationService);
    private readonly roomEndedEffect;

    constructor() {
        this.isCreator = computed(() => this.userRoleService.isCreator());
        this.isStartingGame = computed(() => this.waitingRoomService.isStartingGame());
        this.gameStartError = computed(() => null);
        this.isLoading = computed(
            () => this.waitingRoomService.isCreatingRoom() || this.waitingRoomService.isJoiningRoom() || this.waitingRoomService.isStartingGame(),
        );
        this.roomEndedEffect = this.createRoomEndedEffect();
        this.setupGameStartingSubscription();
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

    async startGame(): Promise<void> {
        const roomId = this.waitingRoomService.roomId();
        if (!roomId) {
            this.notificationService.showErrorAndNavigate(ERROR_MESSAGES.title, ERROR_MESSAGES.accessCodeMissing, ROUTES.home);
            return;
        }

        const result = await firstValueFrom(this.waitingRoomService.startLiveSession(roomId));

        if (!result.success) {
            this.notificationService.showErrorAndNavigate(
                ERROR_MESSAGES.startGameFailed,
                'Une erreur est survenue lors de la création de la partie. Veuillez réessayer.',
                ROUTES.home,
            );
        }
    }

    private setupGameStartingSubscription(): void {
        effect(() => {
            if (this.waitingRoomService.isStartingGame()) {
                setTimeout(() => {
                    this.router.navigate([ROUTES.game]);
                }, NAVIGATION_DELAY_MS);
            }
        });
    }

    private createRoomEndedEffect() {
        return effect(() => {
            const isConnected = this.waitingRoomService.isConnected();
            const hasRoom = this.waitingRoomService.roomId() !== null;
            if (!isConnected && hasRoom) {
                this.handleRoomEnded(RoomEndReason.HostLeft);
            }
        });
    }

    private handleRoomEnded(roomEndReason: RoomEndReason): void {
        this.removePageVisitedFlag();
        this.notificationService.showRoomEndedNotificationAndNavigate(roomEndReason, ROUTES.home);
    }

    private setupParticipantSession(): void {
        this.syncGameIdWithAccessCode();
    }

    private syncGameIdWithAccessCode(): void {
        this.handleMissingGameId();
    }

    private handleMissingGameId(): void {
        const roomId = this.waitingRoomService.roomId();
        if (roomId) {
            this.storeAccessCodeAsGameId(roomId);
        } else {
            this.navigateToJoinSession();
        }
    }

    /**
     * Store the access code as game ID in an appropriate storage mechanism
     * This is a placeholder for the actual implementation
     */
    private storeAccessCodeAsGameId(accessCode: string): void {
        sessionStorage.setItem('current_game_id', accessCode);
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
        const roomId = this.waitingRoomService.roomId();
        if (!roomId) {
            return of(null);
        }

        return this.waitingRoomService.leaveRoom(roomId).pipe(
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
