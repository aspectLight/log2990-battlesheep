import { CommonModule } from '@angular/common';
import { Component, OnDestroy, inject, signal } from '@angular/core';
import { NOTIFICATION_TIMEOUT_MS } from '@app/constants/notification.constants';
import { ROOM_STATUS_MESSAGES, ROOM_STATUS_TITLES } from '@app/constants/room-status.constants';
import { RoomStatusType } from '@app/enums/session.enum';
import { CharacterCreationService } from '@app/services/character-creation/character-creation.service';
import { WaitingRoomSocketService } from '@app/services/waiting-room-socket/waiting-room-socket.service';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-room-status-notification',
    imports: [CommonModule],
    templateUrl: './room-status-notification.component.html',
    styleUrls: ['./room-status-notification.component.scss'],
})
export class RoomStatusNotificationComponent implements OnDestroy {
    readonly isVisible = signal<boolean>(false);
    readonly statusType = signal<RoomStatusType | null>(null);
    readonly statusMessages = ROOM_STATUS_MESSAGES;
    readonly statusTitles = ROOM_STATUS_TITLES;
    readonly roomStatusTypeEnum = RoomStatusType;

    private readonly destroy$ = new Subject<void>();
    private readonly waitingRoomSocket = inject(WaitingRoomSocketService);
    private readonly characterCreationService = inject(CharacterCreationService);
    private notificationTimeout: ReturnType<typeof setTimeout> | null = null;
    private maxPlayers = 0;

    constructor() {
        this.setupRoomStatusListeners();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
        this.clearNotificationTimeout();
    }

    dismissNotification(): void {
        this.isVisible.set(false);
        this.statusType.set(null);
        this.characterCreationService.clearRoomStatus();
    }

    getStatusMessage(): string {
        const currentType = this.statusType();
        return currentType ? this.statusMessages[currentType] : '';
    }

    getStatusTitle(): string {
        const currentType = this.statusType();
        return currentType ? this.statusTitles[currentType] : '';
    }

    showNotification(status: RoomStatusType, autoDismiss = false): void {
        if (status === RoomStatusType.Locked && this.statusType() === RoomStatusType.Full) {
            return;
        }

        this.statusType.set(status);
        this.isVisible.set(true);
        this.characterCreationService.setRoomStatus(status);

        if (autoDismiss) {
            this.clearNotificationTimeout();
            this.notificationTimeout = setTimeout(() => {
                this.dismissNotification();
            }, NOTIFICATION_TIMEOUT_MS);
        }
    }

    private setupRoomStatusListeners(): void {
        this.setupRoomLockListener();
        this.setupRoomFullListener();
        this.setupPlayersChangedListener();
    }

    private setupRoomLockListener(): void {
        this.waitingRoomSocket
            .onRoomLockStatusChanged()
            .pipe(takeUntil(this.destroy$))
            .subscribe((data) => {
                if (data.isLocked && this.statusType() !== RoomStatusType.Full) {
                    this.showNotification(RoomStatusType.Locked);
                } else if (!data.isLocked && this.statusType() === RoomStatusType.Locked) {
                    this.dismissNotification();
                }
            });
    }

    private setupRoomFullListener(): void {
        this.waitingRoomSocket
            .onRoomFull()
            .pipe(takeUntil(this.destroy$))
            .subscribe((data) => {
                this.maxPlayers = data.maxPlayers;
                this.showNotification(RoomStatusType.Full);
            });
    }

    private setupPlayersChangedListener(): void {
        this.waitingRoomSocket
            .onPlayersChanged()
            .pipe(takeUntil(this.destroy$))
            .subscribe((data) => {
                if (this.statusType() === RoomStatusType.Full) {
                    const currentPlayers = data.participants.length;

                    if (currentPlayers < this.maxPlayers) {
                        this.dismissNotification();
                    }
                }
            });
    }

    private clearNotificationTimeout(): void {
        if (this.notificationTimeout) {
            clearTimeout(this.notificationTimeout);
            this.notificationTimeout = null;
        }
    }
}
