import { CommonModule } from '@angular/common';
import { Component, HostListener, OnDestroy, OnInit, inject } from '@angular/core';
import { ActivatedRoute, Router } from '@angular/router';
import { GAME_DISCONNECTED_MESSAGES } from '@app/constants/game-session.constants';
import { GAME_END_NAVIGATION_DELAY, GAME_MESSAGES } from '@app/constants/game-state.constants';
import { WARNING_NOTIFICATION_CONFIG } from '@app/constants/notification.constants';
import { ROUTES } from '@app/constants/routes.constants';
import { ChatRoomComponent } from '@app/directives/components/chat-room/chat-room.component';
import { CombatNotificationComponent } from '@app/directives/components/combat-notification/combat-notification.component';
import { DebugModeIndicatorComponent } from '@app/directives/components/debug-mode-indicator/debug-mode-indicator.component';
import { GameActionsComponent } from '@app/directives/components/game-actions/game-actions.component';
import { GameCanvasComponent } from '@app/directives/components/game-canvas/game-canvas.component';
import { GameInfoPanelComponent } from '@app/directives/components/game-info-panel/game-info-panel.component';
import { GamePlayerListComponent } from '@app/directives/components/game-player-list/game-player-list.component';
import { GamePlayerPanelComponent } from '@app/directives/components/game-player-panel/game-player-panel.component';
import { GameTimerComponent } from '@app/directives/components/game-timer/game-timer.component';
import { InventoryComponent } from '@app/directives/components/inventory/inventory.component';
import { NextPlayerNotificationComponent } from '@app/directives/components/next-player-notification/next-player-notification.component';
import { NotificationDialogComponent } from '@app/directives/components/notification-dialog/notification-dialog.component';
import { GameCleanupService } from '@app/services/game-cleanup/game-cleanup.service';
import { GameStateSocketService } from '@app/services/game-state-socket/game-state-socket.service';
import { NotificationNavigationService } from '@app/services/notification-navigation/notification-navigation.service';
import { NotificationService } from '@app/services/notification/notification.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { GameEndReason } from '@common/dtos/game-event.dto';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-game-page',
    imports: [
        CommonModule,
        GameCanvasComponent,
        GameInfoPanelComponent,
        GamePlayerListComponent,
        GameTimerComponent,
        GamePlayerPanelComponent,
        GameActionsComponent,
        NextPlayerNotificationComponent,
        ChatRoomComponent,
        InventoryComponent,
        NotificationDialogComponent,
        DebugModeIndicatorComponent,
        CombatNotificationComponent,
    ],
    templateUrl: './game-page.component.html',
    styleUrls: ['./game-page.component.scss'],
    standalone: true,
})
export class GamePageComponent implements OnInit, OnDestroy {
    private static readonly refreshFlagKey = 'gamePageRefreshFlag';

    private readonly gameStateSocket = inject(GameStateSocketService);
    private readonly socketClient = inject(SocketClientService);
    private readonly notificationService = inject(NotificationService);
    private readonly notificationNavigationService = inject(NotificationNavigationService);
    private readonly gameCleanupService = inject(GameCleanupService);
    private readonly route = inject(ActivatedRoute);
    private readonly router = inject(Router);
    private readonly destroy$ = new Subject<void>();
    private myId: string | null = null;
    private channelId: string | null = null;

    @HostListener('window:beforeunload', ['$event'])
    handleBeforeUnload(): void {
        sessionStorage.setItem(GamePageComponent.refreshFlagKey, 'true');
        this.leaveGameRoom();
    }

    ngOnInit(): void {
        this.checkForRefresh();
        this.setupSocketIdSubscription();
        this.setupGameEndedSubscription();
        this.extractChannelIdFromRoute();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
        this.leaveGameRoom();
        this.gameCleanupService.cleanupGameState();
    }

    private checkForRefresh(): void {
        const refreshFlag = sessionStorage.getItem(GamePageComponent.refreshFlagKey);

        if (refreshFlag) {
            sessionStorage.removeItem(GamePageComponent.refreshFlagKey);
            this.redirectToHomeOnRefresh();
        }
    }

    private redirectToHomeOnRefresh(): void {
        this.leaveGameRoom();

        this.gameCleanupService.cleanupGameState();

        this.notificationNavigationService.showWarningAndNavigate(GAME_DISCONNECTED_MESSAGES.title, GAME_DISCONNECTED_MESSAGES.message, ROUTES.home);
    }

    private setupSocketIdSubscription(): void {
        this.socketClient
            .getSocketId$()
            .pipe(takeUntil(this.destroy$))
            .subscribe((id) => {
                this.myId = id;
                if (id && this.channelId) {
                    this.joinGameRoom();
                }
            });
    }

    private extractChannelIdFromRoute(): void {
        this.route.params.pipe(takeUntil(this.destroy$)).subscribe((params) => {
            if (params['channelId']) {
                this.channelId = params['channelId'];
                if (this.myId) {
                    this.joinGameRoom();
                }
            }
        });
    }

    private joinGameRoom(): void {
        if (this.myId && this.channelId) {
            this.socketClient.joinRoom(this.channelId);
            this.socketClient.registerPlayerWithRoom(this.channelId, this.myId);
        }
    }

    private leaveGameRoom(): void {
        if (this.channelId && this.myId) {
            this.socketClient.disconnect();
        }
    }

    private setupGameEndedSubscription(): void {
        this.gameStateSocket
            .onGameEnded()
            .pipe(takeUntil(this.destroy$))
            .subscribe((data) => {
                sessionStorage.removeItem(GamePageComponent.refreshFlagKey);
                const reason = data.reason;
                const winnerId = data.winnerId;

                this.showGameEndedNotification(reason, winnerId === this.myId);
            });
    }

    private showGameEndedNotification(reason: GameEndReason, isWinner: boolean): void {
        const title = isWinner ? GAME_MESSAGES.titles.victory : GAME_MESSAGES.titles.gameOver;

        const messages = isWinner ? GAME_MESSAGES.winner : GAME_MESSAGES.gameEnd;
        const message = messages[reason] || (isWinner ? GAME_MESSAGES.winner.default : GAME_MESSAGES.gameEnd.default);

        this.notificationService.showNotification({
            ...WARNING_NOTIFICATION_CONFIG,
            title,
            message,
        });

        this.gameCleanupService.cleanupGameState();

        setTimeout(() => {
            this.router.navigate([ROUTES.home]);
        }, GAME_END_NAVIGATION_DELAY);
    }
}
