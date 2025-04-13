import { DestroyRef, Injectable, Signal, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { WAITING_ROOM_NOTIFICATIONS } from '@app/constants/notification.constants';
import { RoomLockState } from '@app/interfaces/session/room.interface';
import { LobbyFacadeService } from '@app/services/lobby-facade/lobby-facade.service';
import { NotificationNavigationService } from '@app/services/notification-navigation/notification-navigation.service';
import { WaitingRoomSocketService } from '@app/services/waiting-room-socket/waiting-room-socket.service';
import { firstValueFrom } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class RoomLockService {
    readonly isRoomLocked: Signal<boolean>;
    readonly isTogglingLock: Signal<boolean>;
    readonly playerCount: Signal<number>;
    readonly maxPlayers: Signal<number>;

    private readonly isAtMaxCapacity: Signal<boolean>;
    private readonly isManuallyLocked: Signal<boolean>;

    private readonly destroyRef = inject(DestroyRef);
    private readonly lobbyFacade = inject(LobbyFacadeService);
    private readonly waitingRoomSocket = inject(WaitingRoomSocketService);
    private readonly notificationService = inject(NotificationNavigationService);

    private readonly defaultState: RoomLockState = {
        isRoomLocked: false,
        isToggling: false,
        playerCount: 0,
        maxPlayers: 0,
        manuallyLocked: false,
    };

    private readonly state = signal<RoomLockState>({ ...this.defaultState });

    constructor() {
        this.isRoomLocked = computed(() => this.state().isRoomLocked);
        this.isTogglingLock = computed(() => this.state().isToggling);
        this.playerCount = computed(() => this.state().playerCount);
        this.maxPlayers = computed(() => this.state().maxPlayers);
        this.isManuallyLocked = computed(() => this.state().manuallyLocked);
        this.isAtMaxCapacity = computed(() => {
            return this.playerCount() >= this.maxPlayers() && this.maxPlayers() > 0;
        });

        this.setupRoomLockStatusSubscription();
        this.setupPlayersChangedSubscription();
    }

    isUnlockButtonDisabled(): boolean {
        return this.isAtMaxCapacity() && !this.isManuallyLocked();
    }

    cleanup(): void {
        this.state.set({ ...this.defaultState });
    }

    async toggleRoomLock(): Promise<void> {
        const roomId = this.validateRoomToggle();
        if (!roomId) {
            return;
        }

        this.state.update((state) => ({ ...state, isToggling: true }));

        try {
            const isCurrentlyLocked = this.isRoomLocked();
            await (isCurrentlyLocked ? this.handleRoomUnlock(roomId) : this.handleRoomLock(roomId));
        } catch (error) {
            this.showToggleError();
        } finally {
            this.state.update((state) => ({ ...state, isToggling: false }));
        }
    }

    private validateRoomToggle(): string | null {
        const roomId = this.lobbyFacade.roomId();
        if (!roomId) {
            throw new Error('Room not found');
        }
        return roomId;
    }

    private async handleRoomLock(roomId: string): Promise<void> {
        this.state.update((state) => ({
            ...state,
            manuallyLocked: true,
        }));

        const result = await firstValueFrom(this.waitingRoomSocket.lockRoom(roomId));

        if (!result.success) {
            this.state.update((state) => ({
                ...state,
                manuallyLocked: false,
            }));

            this.notificationService.showErrorAndNavigate(
                WAITING_ROOM_NOTIFICATIONS.failedLockRoom.title,
                WAITING_ROOM_NOTIFICATIONS.failedLockRoom.message,
                '',
            );
        }
    }

    private async handleRoomUnlock(roomId: string): Promise<void> {
        const result = await firstValueFrom(this.waitingRoomSocket.unlockRoom(roomId));

        if (!result.success) {
            this.notificationService.showErrorAndNavigate(
                WAITING_ROOM_NOTIFICATIONS.failedUnlockRoom.title,
                WAITING_ROOM_NOTIFICATIONS.failedUnlockRoom.message,
                '',
            );
        }
    }

    private showToggleError(): void {
        this.notificationService.showErrorAndNavigate(
            WAITING_ROOM_NOTIFICATIONS.toggleError.title,
            WAITING_ROOM_NOTIFICATIONS.toggleError.message,
            '',
        );
    }

    private setupRoomLockStatusSubscription(): void {
        this.waitingRoomSocket
            .onRoomLockStatusChanged()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((event) => {
                this.handleRoomLockStatusChange(event.isLocked);
            });
    }

    private handleRoomLockStatusChange(isNowLocked: boolean): void {
        const wasLocked = this.isRoomLocked();

        if (wasLocked && !isNowLocked) {
            this.state.update((state) => ({
                ...state,
                isRoomLocked: isNowLocked,
                manuallyLocked: false,
            }));
        } else {
            this.state.update((state) => ({
                ...state,
                isRoomLocked: isNowLocked,
            }));
        }
    }

    private setupPlayersChangedSubscription(): void {
        this.waitingRoomSocket
            .onPlayersChanged()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((event) => {
                const newPlayerCount = event.participants.length;
                const previousPlayerCount = this.playerCount();

                this.updatePlayerCount(newPlayerCount);
                this.handlePlayerCountChange(newPlayerCount, previousPlayerCount);
            });
    }

    private updatePlayerCount(newPlayerCount: number): void {
        this.state.update((state) => ({
            ...state,
            playerCount: newPlayerCount,
        }));

        if (this.isRoomLocked() && this.maxPlayers() === 0 && !this.isManuallyLocked()) {
            this.state.update((state) => ({
                ...state,
                maxPlayers: newPlayerCount,
            }));
        }
    }

    private handlePlayerCountChange(newPlayerCount: number, previousPlayerCount: number): void {
        if (newPlayerCount < previousPlayerCount && this.isRoomLocked()) {
            if (!this.isManuallyLocked()) {
                this.state.update((state) => ({
                    ...state,
                    maxPlayers: newPlayerCount + 1,
                    manuallyLocked: false,
                }));
            }
        }
    }
}
