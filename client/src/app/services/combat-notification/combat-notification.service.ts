import { Injectable, OnDestroy, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { COMBAT_NOTIFICATION, NOTIFICATION_TIMING } from '@app/constants/notification.constants';
import { CombatSocketService } from '@app/services/combat-socket/combat-socket.service';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { NotificationService } from '@app/services/notification/notification.service';
import { CombatCompletedEventDto, CombatEndReasonType } from '@common/dtos/combat-event.dto';
import { Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class CombatNotificationService implements OnDestroy {
    private readonly destroy$ = new Subject<void>();
    private readonly combatSocketService = inject(CombatSocketService);
    private readonly notificationService = inject(NotificationService);
    private readonly gameStateService = inject(GameStateService);
    private initialized = false;

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    initialize(): void {
        if (this.initialized) {
            return;
        }

        this.setupCombatCompletedNotification();
        this.initialized = true;
    }

    private setupCombatCompletedNotification(): void {
        this.combatSocketService
            .onCombatCompleted()
            .pipe(takeUntilDestroyed())
            .subscribe((data: CombatCompletedEventDto) => {
                this.showCombatCompletionNotification(data);
            });
    }

    private showCombatCompletionNotification(data: CombatCompletedEventDto): void {
        const currentPlayerId = this.gameStateService.myPlayerId();

        if (!currentPlayerId) {
            return;
        }

        const isCurrentPlayerWinner = data.winnerId === currentPlayerId;
        let notification;

        if (data.endReason === CombatEndReasonType.PlayerVictory) {
            notification = isCurrentPlayerWinner ? COMBAT_NOTIFICATION.victory : COMBAT_NOTIFICATION.defeat;
        } else if (data.endReason === CombatEndReasonType.PlayerAbandonment) {
            notification = COMBAT_NOTIFICATION.abandonment;
        } else {
            return;
        }

        this.notificationService.showNotification(notification);

        setTimeout(() => {
            this.notificationService.clearNotification();
        }, NOTIFICATION_TIMING.combatCompletionTimeout);
    }
}
