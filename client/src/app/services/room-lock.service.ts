import { DestroyRef, Injectable, Signal, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';

import { WAITING_ROOM_NOTIFICATIONS } from '@app/constants/notification.constants';
import { firstValueFrom } from 'rxjs';
import { LobbyFacadeService } from './lobby-facade.service';
import { NotificationNavigationService } from './notification-navigation.service';
import { WaitingRoomSocketService } from './waiting-room-socket.service';

/**
 * Service to handle room locking functionality
 * Manages player counts, max capacity and unlock button state
 */
@Injectable({
    providedIn: 'root',
})
export class RoomLockService {
    readonly isRoomLocked: Signal<boolean>;
    readonly isTogglingLock: Signal<boolean>;
    readonly playerCount: Signal<number>;
    readonly maxPlayers: Signal<number>;
    readonly isManuallyLocked: Signal<boolean>;
    readonly isAtMaxCapacity: Signal<boolean>;

    private readonly destroyRef = inject(DestroyRef);
    private readonly lobbyFacade = inject(LobbyFacadeService);
    private readonly waitingRoomSocket = inject(WaitingRoomSocketService);
    private readonly notificationService = inject(NotificationNavigationService);

    private readonly state = signal<{
        isRoomLocked: boolean;
        isToggling: boolean;
        playerCount: number;
        maxPlayers: number;
        manuallyLocked: boolean;
    }>({
        isRoomLocked: false,
        isToggling: false,
        playerCount: 0,
        maxPlayers: 0,
        manuallyLocked: false,
    });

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

    /**
     * Determine if the unlock button should be disabled
     * Only disable if at max capacity and NOT manually locked
     */
    isUnlockButtonDisabled(): boolean {
        return this.isAtMaxCapacity() && !this.isManuallyLocked();
    }

    /**
     * Toggle the room's lock status
     */
    async toggleRoomLock(): Promise<void> {
        const roomId = this.lobbyFacade.roomId();
        if (!roomId) {
            throw new Error('Room not found');
        }

        this.state.update((state) => ({ ...state, isToggling: true }));

        try {
            const isCurrentlyLocked = this.isRoomLocked();

            if (!isCurrentlyLocked) {
                this.state.update((state) => ({
                    ...state,
                    manuallyLocked: true,
                }));
            }

            const result = await firstValueFrom(
                isCurrentlyLocked ? this.waitingRoomSocket.unlockRoom(roomId) : this.waitingRoomSocket.lockRoom(roomId),
            );

            if (!result.success) {
                if (!isCurrentlyLocked) {
                    this.state.update((state) => ({
                        ...state,
                        manuallyLocked: false,
                    }));
                }

                this.notificationService.showErrorAndNavigate(
                    isCurrentlyLocked ? WAITING_ROOM_NOTIFICATIONS.failedUnlockRoom.title : WAITING_ROOM_NOTIFICATIONS.failedLockRoom.title,
                    isCurrentlyLocked ? WAITING_ROOM_NOTIFICATIONS.failedUnlockRoom.message : WAITING_ROOM_NOTIFICATIONS.failedLockRoom.message,
                    '',
                );
            }
        } catch (error) {
            this.notificationService.showErrorAndNavigate(
                WAITING_ROOM_NOTIFICATIONS.toggleError.title,
                WAITING_ROOM_NOTIFICATIONS.toggleError.message,
                '',
            );
        } finally {
            this.state.update((state) => ({ ...state, isToggling: false }));
        }
    }

    /**
     * Subscribe to room lock status changes
     */
    private setupRoomLockStatusSubscription(): void {
        this.waitingRoomSocket
            .onRoomLockStatusChanged()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((event) => {
                const wasLocked = this.isRoomLocked();
                const isNowLocked = event.isLocked;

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
            });
    }

    /**
     * Subscribe to player count changes
     */
    private setupPlayersChangedSubscription(): void {
        this.waitingRoomSocket
            .onPlayersChanged()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((event) => {
                const newPlayerCount = event.participants.length;
                const previousPlayerCount = this.playerCount();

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

                if (newPlayerCount < previousPlayerCount && this.isRoomLocked()) {
                    if (!this.isManuallyLocked()) {
                        this.state.update((state) => ({
                            ...state,
                            maxPlayers: newPlayerCount + 1,
                            manuallyLocked: false,
                        }));
                    }
                }
            });
    }
}
