import { Injectable, OnDestroy, computed, inject, signal } from '@angular/core';
import { UNKNOWN_PLAYER_NAME } from '@app/constants/chat.constants';
import { GameInitializationSocketService } from '@app/services/game-initialization-socket/game-initialization-socket.service';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { LobbyStateService } from '@app/services/lobby-state/lobby-state.service';
import { Subject } from 'rxjs';
import { takeUntil } from 'rxjs/operators';

@Injectable({
    providedIn: 'root',
})
export class ChatPlayerContextService implements OnDestroy {
    readonly isInGame = computed(() => this.isGameMode());

    private readonly lobbyState = inject(LobbyStateService);
    private readonly gamePlayerService = inject(GamePlayerService);
    private readonly gameInitSocket = inject(GameInitializationSocketService);
    private readonly destroy$ = new Subject<void>();

    private readonly isGameMode = signal<boolean>(false);
    private readonly gameChannelId = signal<string | null>(null);

    constructor() {
        this.setupGameInitSubscription();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    setGameMode(isGameMode: boolean): void {
        this.isGameMode.set(isGameMode);
    }

    getPlayerName(playerId: string): string {
        if (this.isGameMode()) {
            const gamePlayers = this.gamePlayerService.getPlayers();
            const player = gamePlayers.find((p) => p.id === playerId);
            return player?.name ?? UNKNOWN_PLAYER_NAME;
        } else {
            const lobbyPlayers = this.lobbyState.players();
            const player = lobbyPlayers.find((p) => p.id === playerId);
            return player?.name ?? UNKNOWN_PLAYER_NAME;
        }
    }

    getCurrentPlayerId(): string | null {
        if (this.isGameMode()) {
            const socketId = this.lobbyState.currentPlayerId();
            return socketId;
        } else {
            return this.lobbyState.currentPlayerId();
        }
    }

    getChannelId(): string | null {
        if (this.isGameMode()) {
            return this.gameChannelId();
        } else {
            return this.lobbyState.roomId();
        }
    }

    isUserAlone(): boolean {
        if (this.isGameMode()) {
            const players = this.gamePlayerService.getPlayers();
            const activePlayers = players.filter((p) => !p.hasAbandoned);
            return activePlayers.length <= 1;
        } else {
            const players = this.lobbyState.players();
            return players.length <= 1;
        }
    }

    private setupGameInitSubscription(): void {
        this.gameInitSocket
            .onGameInitialized()
            .pipe(takeUntil(this.destroy$))
            .subscribe((data) => {
                if (data.success && data.sessionId) {
                    this.gameChannelId.set(data.sessionId);
                }
            });
    }
}
