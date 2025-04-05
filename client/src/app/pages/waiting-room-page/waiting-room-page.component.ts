import { CommonModule } from '@angular/common';
import { Component, computed, DestroyRef, HostListener, inject, OnDestroy, OnInit, Signal, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { AccessCodeDisplayComponent } from '@app/components/access-code-display/access-code-display.component';
import { ChatRoomComponent } from '@app/components/chat-room/chat-room.component';
import { NotificationDialogComponent } from '@app/components/notification-dialog/notification-dialog.component';
import { WaitingRoomPlayerListComponent } from '@app/components/waiting-room-player-list/waiting-room-player-list.component';
import { WAITING_ROOM_MESSAGES } from '@app/constants/game-session.constants';
import { WAITING_ROOM_NOTIFICATIONS } from '@app/constants/notification.constants';
import { ROUTES } from '@app/constants/routes.constants';
import { RoomEventType } from '@app/enums/connection.enum';
import { WaitingRoomError } from '@app/enums/session.enum';
import { ChatPlayerContextService } from '@app/services/chat-player-context/chat-player-context.service';
import { ChatRoomService } from '@app/services/chat-room/chat-room.service';
import { GameBoardService } from '@app/services/game-board/game-board.service';
import { GameInitializationSocketService } from '@app/services/game-initialization-socket/game-initialization-socket.service';
import { LobbyFacadeService } from '@app/services/lobby-facade/lobby-facade.service';
import { NotificationNavigationService } from '@app/services/notification-navigation/notification-navigation.service';
import { RoomLockService } from '@app/services/room-lock/room-lock.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { UserRoleService } from '@app/services/user-role/user-role.service';
import { RoomEndReason } from '@common/dtos/room-event.dto';
import { firstValueFrom } from 'rxjs';

@Component({
    selector: 'app-waiting-room-page',
    imports: [CommonModule, WaitingRoomPlayerListComponent, AccessCodeDisplayComponent, NotificationDialogComponent, ChatRoomComponent],
    templateUrl: './waiting-room-page.component.html',
    styleUrls: ['./waiting-room-page.component.scss'],
})
export class WaitingRoomPageComponent implements OnInit, OnDestroy {
    private static readonly refreshFlagKey = 'waitingRoomRefreshFlag';

    readonly isCreator: Signal<boolean>;
    readonly isStartingGame: Signal<boolean>;
    readonly gameStartError: Signal<string | null>;
    readonly isLoading: Signal<boolean>;
    readonly isRoomLocked: Signal<boolean>;
    readonly isTogglingLock: Signal<boolean>;
    readonly isLeavingRoom: Signal<boolean>;
    readonly playerCount: Signal<number>;
    readonly maxPlayers: Signal<number>;
    readonly isManuallyLocked: Signal<boolean>;
    readonly isAtMaxCapacity: Signal<boolean>;
    readonly hasOnlyOnePlayer: Signal<boolean>;

    private readonly lobbyFacade = inject(LobbyFacadeService);
    private readonly userRoleService = inject(UserRoleService);
    private readonly roomLockService = inject(RoomLockService);
    private readonly router = inject(Router);
    private readonly destroyRef = inject(DestroyRef);
    private readonly notificationService = inject(NotificationNavigationService);
    private readonly gameInitSocket = inject(GameInitializationSocketService);
    private readonly gameBoard = inject(GameBoardService);
    private readonly socketClient = inject(SocketClientService);
    private readonly chatPlayerContext = inject(ChatPlayerContextService);
    private readonly chatService = inject(ChatRoomService);

    private readonly pageState = signal<{ isStartingGame: boolean; error: WaitingRoomError | null; isLeavingRoom: boolean }>({
        isStartingGame: false,
        error: null,
        isLeavingRoom: false,
    });

    constructor() {
        this.isCreator = computed(() => this.userRoleService.isCreator());
        this.isStartingGame = computed(() => this.pageState().isStartingGame);
        this.isLeavingRoom = computed(() => this.pageState().isLeavingRoom);
        this.gameStartError = computed(() => {
            const error = this.pageState().error;
            return error ? WAITING_ROOM_MESSAGES.errors[error].message : null;
        });
        this.isLoading = computed(() => this.pageState().isStartingGame || this.roomLockService.isTogglingLock());

        this.isRoomLocked = this.roomLockService.isRoomLocked;
        this.isTogglingLock = this.roomLockService.isTogglingLock;
        this.playerCount = this.roomLockService.playerCount;
        this.maxPlayers = this.roomLockService.maxPlayers;
        this.isManuallyLocked = this.roomLockService.isManuallyLocked;
        this.isAtMaxCapacity = this.roomLockService.isAtMaxCapacity;
        this.hasOnlyOnePlayer = computed(() => this.playerCount() <= 1);

        this.setupRoomEventsSubscription();
        this.setupGameInitializationSubscription();
    }

    @HostListener('window:beforeunload', ['$event'])
    onBeforeUnload(): void {
        sessionStorage.setItem(WaitingRoomPageComponent.refreshFlagKey, 'true');
    }

    ngOnInit(): void {
        this.chatPlayerContext.setGameMode(false);
        this.chatService.clearMessagesUnlessTransitioning();
        this.checkForRefresh();
        this.setupRoomJoining();
    }

    ngOnDestroy(): void {
        this.lobbyFacade.cleanup();
        this.roomLockService.cleanup();
    }

    isUnlockButtonDisabled(): boolean {
        return this.roomLockService.isUnlockButtonDisabled();
    }

    async toggleRoomLock(): Promise<void> {
        try {
            await this.roomLockService.toggleRoomLock();
        } catch (error) {
            this.handleError(WaitingRoomError.RoomNotFound);
        }
    }

    async leaveRoom(): Promise<void> {
        const roomId = this.lobbyFacade.roomId();
        if (!roomId) {
            this.handleError(WaitingRoomError.RoomNotFound);
            return;
        }

        this.pageState.update((state) => ({ ...state, isLeavingRoom: true }));

        try {
            await firstValueFrom(this.lobbyFacade.leaveRoom(roomId));
            this.router.navigate([ROUTES.home]);
        } catch (error) {
            this.notificationService.showErrorAndNavigate(
                WAITING_ROOM_NOTIFICATIONS.leaveError.title,
                WAITING_ROOM_NOTIFICATIONS.leaveError.message,
                '',
            );
        } finally {
            this.pageState.update((state) => ({ ...state, isLeavingRoom: false }));
        }
    }

    async startGame(): Promise<void> {
        const roomId = this.lobbyFacade.roomId();
        if (!roomId) {
            this.handleError(WaitingRoomError.RoomNotFound);
            return;
        }

        if (!this.isRoomLocked()) {
            this.notificationService.showWarningAndNavigate(
                WAITING_ROOM_NOTIFICATIONS.roomNotLocked.title,
                WAITING_ROOM_NOTIFICATIONS.roomNotLocked.message,
                '',
            );
            return;
        }

        this.pageState.update((state) => ({ ...state, isStartingGame: true, error: null }));

        try {
            await firstValueFrom(this.lobbyFacade.startLiveSession(roomId));
        } catch (error) {
            this.pageState.update((state) => ({ ...state, isStartingGame: false }));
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
            WAITING_ROOM_NOTIFICATIONS.pageRefreshed.title,
            WAITING_ROOM_NOTIFICATIONS.pageRefreshed.message,
            ROUTES.home,
        );
    }

    private setupRoomJoining(): void {
        const roomId = this.lobbyFacade.roomId();

        if (roomId) {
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
                this.pageState.update((state) => ({ ...state, isStartingGame: true }));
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
        this.pageState.update((state) => ({ ...state, error }));

        const lobbyError = this.lobbyFacade.errorCode();
        if (lobbyError) {
            this.lobbyFacade.clearErrorCode();
        }

        if (error === WaitingRoomError.NotEnoughPlayers || error === WaitingRoomError.TooManyPlayers) {
            this.showNotificationForError(error, false);
            return;
        }

        this.showNotificationForError(error, true);
    }

    private showNotificationForError(error: WaitingRoomError, shouldNavigate: boolean): void {
        const errorInfo = WAITING_ROOM_MESSAGES.errors[error];
        if (shouldNavigate) {
            this.notificationService.showErrorAndNavigate(errorInfo.title, errorInfo.message, ROUTES.home);
        } else {
            this.notificationService.showErrorAndNavigate(errorInfo.title, errorInfo.message, '');
        }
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
                        this.chatService.markTransitioningToGame();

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
