import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, inject } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { GAME_MESSAGES } from '@app/constants/game-state.constants';
import { ROUTES } from '@app/constants/routes.constants';
import { ChatRoomComponent } from '@app/directives/components/chat-room/chat-room.component';
import { GameActionsComponent } from '@app/directives/components/game-actions/game-actions.component';
import { GameCanvasComponent } from '@app/directives/components/game-canvas/game-canvas.component';
import { GameInfoPanelComponent } from '@app/directives/components/game-info-panel/game-info-panel.component';
import { GamePlayerPanelComponent } from '@app/directives/components/game-player-panel/game-player-panel.component';
import { GamePlayersListComponent } from '@app/directives/components/game-players-list/game-players-list.component';
import { GameTimerComponent } from '@app/directives/components/game-timer/game-timer.component';
import { InventoryComponent } from '@app/directives/components/inventory/inventory.component';
import { NextPlayerNotificationComponent } from '@app/directives/components/next-player-notification/next-player-notification.component';
import { NotificationNavigationService } from '@app/services/notification.service';
import { GameStateSocketService } from '@app/services/websockets/game-state-socket.service';
import { SocketClientService } from '@app/services/websockets/socket-client.service';
import { GameEndReason } from '@common/dto/live-session/events/game-state.event.dto';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-game-page',
    imports: [
        CommonModule,
        GameCanvasComponent,
        GameInfoPanelComponent,
        GamePlayersListComponent,
        GameTimerComponent,
        GamePlayerPanelComponent,
        GameActionsComponent,
        NextPlayerNotificationComponent,
        ChatRoomComponent,
        InventoryComponent,
    ],
    templateUrl: './game-page.component.html',
    styleUrls: ['./game-page.component.scss'],
})
export class GamePageComponent implements OnInit, OnDestroy {
    private readonly gameStateSocket = inject(GameStateSocketService);
    private readonly socketClient = inject(SocketClientService);
    private readonly notificationService = inject(NotificationNavigationService);
    private readonly route = inject(ActivatedRoute);
    private readonly destroy$ = new Subject<void>();
    private myId: string | null = null;
    private channelId: string | null = null;

    ngOnInit(): void {
        this.setupSocketIdSubscription();
        this.setupGameEndedSubscription();
        this.extractChannelIdFromRoute();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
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

    private setupGameEndedSubscription(): void {
        this.gameStateSocket
            .onGameEnded()
            .pipe(takeUntil(this.destroy$))
            .subscribe((data) => {
                const reason = data.reason;
                const winnerId = data.winnerId;

                this.showGameEndedNotification(reason, winnerId === this.myId);
            });
    }

    private showGameEndedNotification(reason: GameEndReason, isWinner: boolean): void {
        const title = isWinner ? GAME_MESSAGES.titles.victory : GAME_MESSAGES.titles.gameOver;

        const messages = isWinner ? GAME_MESSAGES.winner : GAME_MESSAGES.gameEnd;
        const message = messages[reason] || (isWinner ? GAME_MESSAGES.winner.default : GAME_MESSAGES.gameEnd.default);

        this.notificationService.showWarningAndNavigate(title, message, ROUTES.home);
    }
}
