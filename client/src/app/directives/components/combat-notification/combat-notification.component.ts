import { CommonModule } from '@angular/common';
import { Component, OnDestroy, inject, signal } from '@angular/core';
import { COMBAT_NOTIFICATION_TIMEOUT, getCombatVictoryMessage } from '@app/constants/combat.constants';
import { CombatSocketService } from '@app/services/combat-socket.service/combat-socket.service';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { CombatCompletedEventDto } from '@common/dtos/combat-event.dto';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-combat-notification',
    imports: [CommonModule],
    templateUrl: './combat-notification.component.html',
    styleUrls: ['./combat-notification.component.scss'],
})
export class CombatNotificationComponent implements OnDestroy {
    readonly isVisible = signal<boolean>(false);
    readonly message = signal<string>('');

    private readonly destroy$ = new Subject<void>();
    private readonly combatSocket = inject(CombatSocketService);
    private readonly socketClient = inject(SocketClientService);
    private readonly playerService = inject(GamePlayerService);
    private currentPlayerId: string | null = null;
    private notificationTimeout: ReturnType<typeof setTimeout> | null = null;

    constructor() {
        this.setupSocketIdSubscription();
        this.setupCombatCompletionUpdates();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
        this.clearNotificationTimeout();
    }

    dismissNotification(): void {
        this.isVisible.set(false);
    }

    private setupSocketIdSubscription(): void {
        this.socketClient
            .getSocketId$()
            .pipe(takeUntil(this.destroy$))
            .subscribe((id) => {
                this.currentPlayerId = id;
            });
    }

    private setupCombatCompletionUpdates(): void {
        this.combatSocket
            .onCombatCompleted()
            .pipe(takeUntil(this.destroy$))
            .subscribe((event: CombatCompletedEventDto) => {
                this.handleCombatCompletion(event);
            });
    }

    private handleCombatCompletion(event: CombatCompletedEventDto): void {
        if (this.isPlayerInCombat(event)) {
            const winner = this.playerService.getPlayers().find((p) => p.id === event.winnerId);

            if (winner) {
                this.message.set(getCombatVictoryMessage(winner.name));
                this.isVisible.set(true);
                this.clearNotificationTimeout();
                this.notificationTimeout = setTimeout(() => {
                    this.dismissNotification();
                }, COMBAT_NOTIFICATION_TIMEOUT);
            }
        }
    }

    private isPlayerInCombat(event: CombatCompletedEventDto): boolean {
        return this.currentPlayerId === event.winnerId || this.currentPlayerId === event.loserId;
    }

    private clearNotificationTimeout(): void {
        if (this.notificationTimeout) {
            clearTimeout(this.notificationTimeout);
            this.notificationTimeout = null;
        }
    }
}
