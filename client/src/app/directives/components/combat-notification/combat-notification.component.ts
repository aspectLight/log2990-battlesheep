import { CommonModule } from '@angular/common';
import { Component, OnDestroy, inject, signal } from '@angular/core';
import { COMBAT_NOTIFICATION_TIMEOUT, getCombatVictoryMessage } from '@app/constants/combat.constants';
import { CombatSocketService } from '@app/services/combat-socket.service/combat-socket.service';
import { GamePlayerService } from '@app/services/game-player.service';
import { SocketClientService } from '@app/services/socket-client.service';
import { CombatCompletedEventDto, CombatEndReasonType } from '@common/dtos/combat-event.dto';
import { Subject, takeUntil } from 'rxjs';

const DEFAULT_COMBAT_END_MESSAGE = 'Combat terminé';

type MessageGeneratorFn = (props: { winnerId?: string; loserId?: string; playerService: GamePlayerService }) => string;

const COMBAT_END_MESSAGES: Record<CombatEndReasonType, MessageGeneratorFn> = {
    [CombatEndReasonType.PlayerVictory]: ({ winnerId, playerService }) => {
        if (!winnerId) return DEFAULT_COMBAT_END_MESSAGE;
        const winner = playerService.getPlayers().find((p) => p.id === winnerId);
        return winner ? getCombatVictoryMessage(winner.name) : DEFAULT_COMBAT_END_MESSAGE;
    },
    [CombatEndReasonType.PlayerEvasion]: ({ loserId, playerService }) => {
        if (!loserId) return 'Combat terminé par évasion';
        const escaper = playerService.getPlayers().find((p) => p.id === loserId);
        return escaper ? `${escaper.name} s'est échappé du combat` : 'Combat terminé par évasion';
    },
    [CombatEndReasonType.PlayerAbandonment]: ({ loserId, playerService }) => {
        if (!loserId) return 'Combat terminé - un joueur a quitté';
        const quitter = playerService.getPlayers().find((p) => p.id === loserId);
        return quitter ? `${quitter.name} a abandonné le combat` : 'Combat terminé - un joueur a quitté';
    },
};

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
        if (!this.currentPlayerId) return;

        const isParticipant = this.currentPlayerId === event.winnerId || this.currentPlayerId === event.loserId;
        if (!isParticipant) return;

        const notificationMessage = this.getCombatEndMessage(event);

        this.message.set(notificationMessage);
        this.isVisible.set(true);
        this.clearNotificationTimeout();
        this.notificationTimeout = setTimeout(() => {
            this.dismissNotification();
        }, COMBAT_NOTIFICATION_TIMEOUT);
    }

    private getCombatEndMessage(event: CombatCompletedEventDto): string {
        const messageGenerator = COMBAT_END_MESSAGES[event.endReason];

        if (messageGenerator) {
            return messageGenerator({
                winnerId: event.winnerId,
                loserId: event.loserId,
                playerService: this.playerService,
            });
        }

        return DEFAULT_COMBAT_END_MESSAGE;
    }

    private clearNotificationTimeout(): void {
        if (this.notificationTimeout) {
            clearTimeout(this.notificationTimeout);
            this.notificationTimeout = null;
        }
    }
}
