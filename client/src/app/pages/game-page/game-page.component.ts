import { CommonModule } from '@angular/common';
import { Component, HostListener, inject, OnDestroy, OnInit } from '@angular/core';
import { Router } from '@angular/router';
import { CombatInterfaceComponent } from '@app/components/combat-interface/combat-interface.component';
import { DebugModeIndicatorComponent } from '@app/components/debug-mode-indicator/debug-mode-indicator.component';
import { GameActionsComponent } from '@app/components/game-actions/game-actions.component';
import { GameCanvasComponent } from '@app/components/game-canvas/game-canvas.component';
import { GameCommunicationComponent } from '@app/components/game-communication/game-communication.component';
import { GameInfoPanelComponent } from '@app/components/game-info-panel/game-info-panel.component';
import { GamePlayerListComponent } from '@app/components/game-player-list/game-player-list.component';
import { GamePlayerPanelComponent } from '@app/components/game-player-panel/game-player-panel.component';
import { GameTimerComponent } from '@app/components/game-timer/game-timer.component';
import { GameplayActionsComponent } from '@app/components/gameplay-actions/gameplay-actions.component';
import { InventoryComponent } from '@app/components/inventory/inventory.component';
import { NextPlayerNotificationComponent } from '@app/components/next-player-notification/next-player-notification.component';
import { NotificationDialogComponent } from '@app/components/notification-dialog/notification-dialog.component';
import { GAME_DISCONNECTED_MESSAGES } from '@app/constants/game-session.constants';
import { GAME_END_NAVIGATION_DELAY, GAME_MESSAGES } from '@app/constants/game-state.constants';
import { NOTIFICATION_TIMING, WARNING_NOTIFICATION_CONFIG } from '@app/constants/notification.constants';
import { ROUTES } from '@app/constants/routes.constants';
import { NotificationContextType } from '@app/enums/notification.enum';
import { ChatPlayerContextService } from '@app/services/chat-player-context/chat-player-context.service';
import { ChatRoomService } from '@app/services/chat-room/chat-room.service';
import { DebugModeStateService } from '@app/services/debug-mode-state/debug-mode-state.service';
import { GameCleanupService } from '@app/services/game-cleanup/game-cleanup.service';
import { GameJournalService } from '@app/services/game-journal/game-journal.service';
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
        InventoryComponent,
        NotificationDialogComponent,
        DebugModeIndicatorComponent,
        GameplayActionsComponent,
        CombatInterfaceComponent,
        GameCommunicationComponent,
    ],
    templateUrl: './game-page.component.html',
    styleUrls: ['./game-page.component.scss'],
})
export class GamePageComponent implements OnInit, OnDestroy {
    private static readonly refreshFlagKey = 'gamePageRefreshFlag';

    private readonly gameStateSocket = inject(GameStateSocketService);
    private readonly socketClient = inject(SocketClientService);
    private readonly notificationService = inject(NotificationService);
    private readonly notificationNavigationService = inject(NotificationNavigationService);
    private readonly gameCleanupService = inject(GameCleanupService);
    private readonly router = inject(Router);
    private readonly destroy$ = new Subject<void>();
    private readonly chatPlayerContext = inject(ChatPlayerContextService);
    private readonly chatService = inject(ChatRoomService);
    private readonly gameJournalService = inject(GameJournalService);
    private readonly debugModeStateService = inject(DebugModeStateService);
    private myId: string | null = null;

    @HostListener('window:beforeunload', ['$event'])
    handleBeforeUnload(): void {
        sessionStorage.setItem(GamePageComponent.refreshFlagKey, 'true');
    }

    ngOnInit(): void {
        this.chatPlayerContext.setGameMode(true);
        this.chatService.clearMessagesUnlessTransitioning();
        this.checkForRefresh();
        this.setupSocketIdSubscription();
        this.setupGameEndedSubscription();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
        this.gameCleanupService.cleanupGameState();
        this.gameJournalService.clear();
        this.debugModeStateService.clear();
    }

    private checkForRefresh(): void {
        const refreshFlag = sessionStorage.getItem(GamePageComponent.refreshFlagKey);

        if (refreshFlag) {
            sessionStorage.removeItem(GamePageComponent.refreshFlagKey);
            this.redirectToHomeOnRefresh();
        }
    }

    private redirectToHomeOnRefresh(): void {
        this.gameCleanupService.cleanupGameState();
        this.chatService.clearMessages();
        this.notificationNavigationService.showWarningAndNavigate(GAME_DISCONNECTED_MESSAGES.title, GAME_DISCONNECTED_MESSAGES.message, ROUTES.home);
    }

    private setupSocketIdSubscription(): void {
        this.socketClient
            .getSocketId$()
            .pipe(takeUntil(this.destroy$))
            .subscribe((id) => {
                this.myId = id;
            });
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
        const message = messages[reason] ?? (isWinner ? GAME_MESSAGES.winner.default : GAME_MESSAGES.gameEnd.default);

        const navigationDelay = reason === GameEndReason.CombatDomination ? GAME_END_NAVIGATION_DELAY * 2 : GAME_END_NAVIGATION_DELAY;

        setTimeout(() => {
            this.notificationService.showNotification({
                ...WARNING_NOTIFICATION_CONFIG,
                title,
                message,
                contextType: isWinner ? NotificationContextType.Victory : NotificationContextType.Defeat,
            });

            this.gameCleanupService.cleanupGameState();
        }, NOTIFICATION_TIMING.notificationRenderDelay);

        setTimeout(() => {
            this.router.navigate([ROUTES.home]);
        }, navigationDelay);
    }
}
