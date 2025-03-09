import { Injectable, Injector, OnDestroy, Signal, effect, inject, runInInjectionContext, signal } from '@angular/core';
import { GameSessionService } from '@app/services/game/session/game-session.service';
import { WaitingRoomPlayer, WaitingRoomService } from '@app/services/waiting-room/waiting-room.service';
import { Avatar } from '@common/enums/avatar.enum';
import { BehaviorSubject, Observable, Subscription } from 'rxjs';

export interface AvatarInUse {
    avatar: Avatar;
    playerName: string;
}

@Injectable({
    providedIn: 'root',
})
export class AvatarWatchService implements OnDestroy {
    readonly takenAvatars: Signal<Avatar[]>;
    readonly isInitialized: Signal<boolean>;

    private readonly injector = inject(Injector);
    private readonly gameSessionService = inject(GameSessionService);
    private readonly waitingRoomService = inject(WaitingRoomService);
    private readonly takenAvatarsSignal = signal<Avatar[]>([]);
    private readonly isInitializedSignal = signal<boolean>(false);
    private readonly avatarsInUseSubject = new BehaviorSubject<AvatarInUse[]>([]);
    private readonly eventSubscriptions = new Subscription();

    constructor() {
        this.takenAvatars = this.takenAvatarsSignal.asReadonly();
        this.isInitialized = this.isInitializedSignal.asReadonly();
        this.setupInitializationWatcher();

        this.mapPlayerToAvatarInfo = this.mapPlayerToAvatarInfo.bind(this);
    }

    isAvatarTaken(avatar: Avatar): boolean {
        return this.takenAvatarsSignal().includes(avatar);
    }

    getPlayerNameUsingAvatar(avatar: Avatar): string | null {
        const avatarInfo = this.findAvatarInfo(avatar);
        return avatarInfo?.playerName ?? null;
    }

    getAvatarsInUse(): Observable<AvatarInUse[]> {
        return this.avatarsInUseSubject.asObservable();
    }

    ngOnDestroy(): void {
        this.cleanupSubscriptions();
        this.isInitializedSignal.set(false);
    }

    private findAvatarInfo(avatar: Avatar): AvatarInUse | undefined {
        return this.avatarsInUseSubject.value.find((info) => info.avatar === avatar || info.avatar === avatar.toString());
    }

    private setupInitializationWatcher(): void {
        effect(() => {
            const accessCode = this.gameSessionService.getAccessCode();
            if (accessCode && !this.isInitializedSignal()) {
                this.initializeForRoom();
            }
        });
    }

    private initializeForRoom(): void {
        this.isInitializedSignal.set(true);
        this.initializeAvatarTracking();
    }

    private cleanupSubscriptions(): void {
        this.eventSubscriptions.unsubscribe();
    }

    private initializeAvatarTracking(): void {
        this.loadInitialPlayers();
        this.setupPlayerWatcher();
    }

    private loadInitialPlayers(): void {
        const players = this.waitingRoomService.players();
        if (players && players.length > 0) {
            const avatarsInUse = this.extractAvatarInfoFromWaitingRoomPlayers(players);
            this.updateAvatarInUse(avatarsInUse);
        }
    }

    private extractAvatarInfoFromWaitingRoomPlayers(players: WaitingRoomPlayer[]): AvatarInUse[] {
        return players.map(this.mapPlayerToAvatarInfo);
    }

    private mapPlayerToAvatarInfo(player: WaitingRoomPlayer): AvatarInUse {
        return {
            avatar: player.avatar,
            playerName: player.name || '',
        };
    }

    private setupPlayerWatcher(): void {
        queueMicrotask(() => {
            runInInjectionContext(this.injector, () => {
                const playerWatcher = effect(() => {
                    const players = this.waitingRoomService.players();
                    const avatarsInUse = this.extractAvatarInfoFromWaitingRoomPlayers(players);
                    this.updateAvatarInUse(avatarsInUse);
                });

                this.eventSubscriptions.add({
                    unsubscribe: () => {
                        playerWatcher.destroy();
                    },
                } as Subscription);
            });
        });
    }

    private updateAvatarInUse(avatarsInUse: AvatarInUse[]): void {
        this.avatarsInUseSubject.next(avatarsInUse);
        this.updateTakenAvatarsSignal(avatarsInUse);
    }

    private updateTakenAvatarsSignal(avatarsInUse: AvatarInUse[]): void {
        const takenAvatars = avatarsInUse.map((info) => info.avatar).filter((avatar) => !!avatar);
        this.takenAvatarsSignal.set(takenAvatars);
    }
}
