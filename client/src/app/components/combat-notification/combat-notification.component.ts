import { CommonModule } from '@angular/common';
import { Component, OnDestroy, effect, inject, signal } from '@angular/core';
import { COMBAT_END_PERSONALIZED_MESSAGES, COMBAT_NOTIFICATION_TIMEOUT, DEFAULT_COMBAT_END_MESSAGE } from '@app/constants/combat.constants';
import { CombatSocketService } from '@app/services/combat-socket.service/combat-socket.service';
import { NotificationService } from '@app/services/notification.service';
import { SocketClientService } from '@app/services/socket-client.service';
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
    private readonly notificationService = inject(NotificationService);
    private currentPlayerId: string | null = null;
    private notificationTimeout: ReturnType<typeof setTimeout> | null = null;

    constructor() {
        this.setupSocketIdSubscription();
        this.setupCombatCompletionUpdates();
        this.setupNotificationServiceEffect();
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

    private setupNotificationServiceEffect(): void {
        effect(() => {
            const notification = this.notificationService.notification();
            if (notification) {
                this.isVisible.set(false);
                this.clearNotificationTimeout();
            }
        });
    }

    private handleCombatCompletion(event: CombatCompletedEventDto): void {
        const isParticipant = this.currentPlayerId === event.winnerId || this.currentPlayerId === event.loserId;
        if (!isParticipant) return;

        if (this.notificationService.notification()) {
            return;
        }

        const notificationMessage = this.getCombatEndMessage(event);

        this.message.set(notificationMessage);
        this.isVisible.set(true);
        this.clearNotificationTimeout();
        this.notificationTimeout = setTimeout(() => {
            this.dismissNotification();
        }, COMBAT_NOTIFICATION_TIMEOUT);
    }

    private getCombatEndMessage(event: CombatCompletedEventDto): string {
        const messageGenerator = COMBAT_END_PERSONALIZED_MESSAGES[event.endReason];

        if (messageGenerator) {
            return messageGenerator({
                winnerId: event.winnerId,
                loserId: event.loserId,
                currentPlayerId: this.currentPlayerId,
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
