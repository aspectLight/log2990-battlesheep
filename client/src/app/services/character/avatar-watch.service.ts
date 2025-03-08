import { Injectable, OnDestroy, Signal, effect, inject, signal } from '@angular/core';
import { GameSessionService } from '@app/services/game/session/game-session.service';
import { WaitingRoomGateway } from '@app/services/gateway/waiting-room.gateway';
import { Avatar } from '@common/enums/avatar.enum';
import { BehaviorSubject, Observable, Subscription, of } from 'rxjs';
import { catchError, map } from 'rxjs/operators';

export interface AvatarInUse {
    avatar: Avatar;
    playerName: string;
}

@Injectable({
    providedIn: 'root',
})
export class AvatarWatchService implements OnDestroy {
    private readonly gameSessionService = inject(GameSessionService);
    private readonly waitingRoomGateway = inject(WaitingRoomGateway);
    private readonly takenAvatarsSignal = signal<Avatar[]>([]);
    private readonly avatarsInUseSubject = new BehaviorSubject<AvatarInUse[]>([]);
    private eventSubscriptions = new Subscription();
    private initialized = false;

    readonly takenAvatars: Signal<Avatar[]> = this.takenAvatarsSignal.asReadonly();

    constructor() {
        effect(() => {
            const accessCode = this.gameSessionService.getAccessCode();
            if (accessCode && !this.initialized) {
                this.initialized = true;
                this.initializeAvatarTracking(accessCode);
            }
        });
    }

    // Check if an avatar is taken
    isAvatarTaken(avatar: Avatar): boolean {
        return this.takenAvatarsSignal().includes(avatar);
    }

    // Get player name using an avatar (if any)
    getPlayerNameUsingAvatar(avatar: Avatar): string | null {
        const avatarInfo = this.avatarsInUseSubject.value.find((info) => info.avatar === avatar || info.avatar === avatar.toString());
        return avatarInfo?.playerName || null;
    }

    // Get list of avatars in use
    getAvatarsInUse(): Observable<AvatarInUse[]> {
        return this.avatarsInUseSubject.asObservable();
    }

    ngOnDestroy(): void {
        this.eventSubscriptions.unsubscribe();
        this.initialized = false;
    }

    private initializeAvatarTracking(roomId: string): void {
        // Initial load of players in the room
        this.loadInitialPlayers(roomId);

        // Set up event listeners for player changes
        this.subscribeToPlayerEvents();
    }

    private loadInitialPlayers(roomId: string): void {
        this.waitingRoomGateway
            .getRoomPlayers(roomId)
            .pipe(
                map((result) => {
                    return result.players.map((player) => ({
                        avatar: player.avatar as Avatar,
                        playerName: player.name,
                    }));
                }),
                catchError((err) => {
                    // eslint-disable-next-line no-console
                    console.warn('[AvatarWatchService] Error loading initial players:', err);
                    return of([]);
                }),
            )
            .subscribe((avatarsInUse) => {
                this.updateAvatarInUse(avatarsInUse);
            });
    }

    private subscribeToPlayerEvents(): void {
        // Listen for player joined events
        const joinedSub = this.waitingRoomGateway.roomJoined$.subscribe((result) => {
            if (result.isJoined && result.players) {
                const avatarsInUse = result.players.map((player) => ({
                    avatar: player.avatar as Avatar,
                    playerName: player.name,
                }));
                this.updateAvatarInUse(avatarsInUse);
            }
        });

        // Listen for player left events
        const leftSub = this.waitingRoomGateway.roomLeft$.subscribe((result) => {
            const avatarsInUse = result.players.map((player) => ({
                avatar: player.avatar as Avatar,
                playerName: player.name,
            }));
            this.updateAvatarInUse(avatarsInUse);
        });

        // Listen for player removed events
        const removedSub = this.waitingRoomGateway.playerRemoved$.subscribe((result) => {
            if (result.success) {
                const avatarsInUse = result.players.map((player) => ({
                    avatar: player.avatar as Avatar,
                    playerName: player.name,
                }));
                this.updateAvatarInUse(avatarsInUse);
            }
        });

        // Add all subscriptions to our subscription container
        this.eventSubscriptions.add(joinedSub);
        this.eventSubscriptions.add(leftSub);
        this.eventSubscriptions.add(removedSub);
    }

    private updateAvatarInUse(avatarsInUse: AvatarInUse[]): void {
        // Update the BehaviorSubject with new values
        this.avatarsInUseSubject.next(avatarsInUse);

        // Update the signal for taken avatars
        const takenAvatars = avatarsInUse.map((info) => info.avatar).filter((avatar) => !!avatar);

        // eslint-disable-next-line no-console
        console.log('[AvatarWatchService] Avatars in use updated:', takenAvatars);

        // Update the signal
        this.takenAvatarsSignal.set(takenAvatars);
    }
}
