import { CommonModule } from '@angular/common';
import { Component, computed, DestroyRef, HostListener, inject, OnDestroy, OnInit, Signal, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { WAITING_ROOM_MESSAGES, WaitingRoomError } from '@app/constants/game-session.constants';
import { ROUTES } from '@app/constants/routes.constants';
import { AccessCodeDisplayComponent } from '@app/directives/components/access-code-display/access-code-display.component';
import { NotificationDialogComponent } from '@app/directives/components/notification-dialog/notification-dialog.component';
import { WaitingRoomPlayerListComponent } from '@app/directives/components/waiting-room-player-list/waiting-room-player-list.component';
import { HasRoleDirective } from '@app/directives/structural/has-role.directive';
import { RoomEventType } from '@app/enums/connection.enum';
import { WaitingRoomPageState } from '@app/interfaces/session.interface';
import { GameBoardService } from '@app/services/game-board.service';
import { LobbyFacadeService } from '@app/services/lobby/lobby-facade.service';
import { NotificationNavigationService } from '@app/services/notification.service';
import { UserRoleService } from '@app/services/user-role.service';
import { GameInitializationSocketService } from '@app/services/websockets/game-initialization-socket.service';
import { SocketClientService } from '@app/services/websockets/socket-client.service';
import { RoomEndReason } from '@common/dto/session/waiting-room.event-type';
import { firstValueFrom } from 'rxjs';

@Component({
    selector: 'app-waiting-room-page',
    imports: [CommonModule, WaitingRoomPlayerListComponent, AccessCodeDisplayComponent, HasRoleDirective, NotificationDialogComponent],
    templateUrl: './waiting-room-page.component.html',
    styleUrls: ['./waiting-room-page.component.scss'],
})
export class WaitingRoomPageComponent implements OnInit, OnDestroy {
    private static readonly refreshFlagKey = 'waitingRoomRefreshFlag';

    readonly isCreator: Signal<boolean>;
    readonly isStartingGame: Signal<boolean>;
    readonly gameStartError: Signal<WaitingRoomError | null>;
    readonly isLoading: Signal<boolean>;

    private readonly lobbyFacade = inject(LobbyFacadeService);
    private readonly userRoleService = inject(UserRoleService);
    private readonly router = inject(Router);
    private readonly destroyRef = inject(DestroyRef);
    private readonly notificationService = inject(NotificationNavigationService);
    private readonly gameInitSocket = inject(GameInitializationSocketService);
    private readonly gameBoard = inject(GameBoardService);
    private readonly socketClient = inject(SocketClientService);

    private readonly pageState = signal<WaitingRoomPageState>({
        isStartingGame: false,
        error: null,
    });

    constructor() {
        this.isCreator = computed(() => this.userRoleService.isCreator());
        this.isStartingGame = computed(() => this.pageState().isStartingGame);
        this.gameStartError = computed(() => this.pageState().error);
        this.isLoading = computed(() => this.pageState().isStartingGame);

        this.setupRoomEventsSubscription();
        this.setupGameInitializationSubscription();
    }

    @HostListener('window:beforeunload', ['$event'])
    onBeforeUnload(): void {
        sessionStorage.setItem(WaitingRoomPageComponent.refreshFlagKey, 'true');
    }

    ngOnInit(): void {
        this.checkForRefresh();
        this.setupRoomJoining();
    }

    ngOnDestroy(): void {
        this.lobbyFacade.cleanup();
    }

    async startGame(): Promise<void> {
        const roomId = this.lobbyFacade.roomId();
        if (!roomId) {
            this.handleError(WaitingRoomError.RoomNotFound);
            return;
        }

        this.pageState.update((state: WaitingRoomPageState) => ({ ...state, isStartingGame: true, error: null }));

        try {
            await firstValueFrom(this.lobbyFacade.startLiveSession(roomId));
        } catch (error) {
            this.handleError(WaitingRoomError.StartGameFailed);
        }
    }

    private checkForRefresh(): void {
        const refreshFlag = sessionStorage.getItem(WaitingRoomPageComponent.refreshFlagKey);

        if (refreshFlag) {
            sessionStorage.removeItem(WaitingRoomPageComponent.refreshFlagKey);
            this.redirectToHomeOnRefresh();
        }
    }

    private redirectToHomeOnRefresh(): void {
        this.router.navigate([ROUTES.home]);
        this.notificationService.showWarningAndNavigate(
            'Page Refreshed',
            'You were redirected because the waiting room page was refreshed.',
            ROUTES.home,
        );
    }

    private setupRoomJoining(): void {
        const roomId = this.lobbyFacade.roomId();

        if (roomId) {
            this.socketClient.joinRoom(roomId);

            this.socketClient
                .getSocketId$()
                .pipe(takeUntilDestroyed(this.destroyRef))
                .subscribe((socketId) => {
                    if (socketId) {
                        this.socketClient.registerPlayerWithRoom(roomId, socketId);
                    }
                });
        }
    }

    private setupRoomEventsSubscription(): void {
        this.lobbyFacade.roomEvents$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((event) => this.handleRoomEvent(event));
    }

    private handleRoomEvent(event: { type: RoomEventType }): void {
        switch (event.type) {
            case RoomEventType.AdminLeft:
                this.handleRoomEnded(RoomEndReason.HostLeft);
                break;
            case RoomEventType.PlayerKicked:
                this.handleError(WaitingRoomError.PlayerKicked);
                break;
            case RoomEventType.RoomClosed:
                this.handleError(WaitingRoomError.RoomClosed);
                break;
            case RoomEventType.GameStarted:
                this.pageState.update((state: WaitingRoomPageState) => ({ ...state, isStartingGame: true }));
                break;
            case RoomEventType.Error:
                if (this.pageState().isStartingGame) {
                    this.handleError(WaitingRoomError.StartGameFailed);
                }
                break;
        }
    }

    private handleRoomEnded(roomEndReason: RoomEndReason): void {
        sessionStorage.removeItem(WaitingRoomPageComponent.refreshFlagKey);
        this.notificationService.showRoomEndedNotificationAndNavigate(roomEndReason, ROUTES.home);
    }

    private handleError(error: WaitingRoomError): void {
        sessionStorage.removeItem(WaitingRoomPageComponent.refreshFlagKey);
        this.pageState.update((state: WaitingRoomPageState) => ({ ...state, error }));
        const errorMessage = WAITING_ROOM_MESSAGES.errors[error];
        this.notificationService.showErrorAndNavigate(errorMessage.title, errorMessage.message, ROUTES.home);
    }

    private setupGameInitializationSubscription(): void {
        this.gameInitSocket
            .onGameInitialized()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: async (data) => {
                    try {
                        sessionStorage.removeItem(WaitingRoomPageComponent.refreshFlagKey);
                        await this.gameBoard.initializeFromGameInit(data);
                        this.router.navigate([ROUTES.game]);
                    } catch (error) {
                        this.handleError(WaitingRoomError.StartGameFailed);
                    }
                },
                error: () => {
                    this.handleError(WaitingRoomError.StartGameFailed);
                },
            });
    }
}
