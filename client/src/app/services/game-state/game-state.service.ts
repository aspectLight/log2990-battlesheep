import { DestroyRef, Injectable, Signal, computed, inject, signal } from '@angular/core';
import { takeUntilDestroyed, toSignal } from '@angular/core/rxjs-interop';
import { Player } from '@app/interfaces/player.interface';
import { GameInitializationSocketService } from '@app/services/game-initialization-socket/game-initialization-socket.service';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { GameStateSocketService } from '@app/services/game-state-socket/game-state-socket.service';
import { SocketClientService } from '@app/services/socket-client/socket-client.service';
import { TimerSocketService } from '@app/services/timer-socket/timer-socket.service';
import { GameSize } from '@common/enums/game-size.enum';
import { map } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class GameStateService {
    readonly timer: Signal<number>;
    readonly currentPlayerId: Signal<string | undefined>;
    readonly nextPlayerId: Signal<string | undefined>;
    readonly playerCount: Signal<number>;
    readonly currentPlayerName: Signal<string>;
    readonly myPlayer: Signal<Player | undefined>;
    readonly otherPlayers: Signal<Player[]>;
    readonly myPlayerId: Signal<string | null>;
    readonly adminId = signal<string | undefined>(undefined);
    readonly sessionId = signal<string | undefined>(undefined);
    readonly turnTimeRemaining = signal<number | undefined>(undefined);
    readonly activeParticipantCount = signal<number | undefined>(undefined);
    readonly isInitialized = signal<boolean>(false);
    readonly isMyTurn: Signal<boolean>;
    readonly gameSize = signal<GameSize | undefined>(undefined);
    readonly isTimerPaused = signal<boolean>(false);

    private readonly currentPlayerIdSignal = signal<string | undefined>(undefined);
    private readonly nextPlayerIdSignal = signal<string | undefined>(undefined);
    private readonly destroyRef = inject(DestroyRef);
    private readonly defaultActionsPerRound = 1;

    constructor(
        private readonly gameStateSocket: GameStateSocketService,
        private readonly timerSocket: TimerSocketService,
        private readonly gamePlayerService: GamePlayerService,
        private readonly socketClient: SocketClientService,
        private readonly gameInitSocket: GameInitializationSocketService,
    ) {
        this.timer = toSignal(this.timerSocket.onTimerUpdated().pipe(map((event) => event.timeRemaining)), { initialValue: 0 });
        this.currentPlayerId = this.currentPlayerIdSignal.asReadonly();
        this.nextPlayerId = this.nextPlayerIdSignal.asReadonly();
        this.myPlayerId = toSignal(this.socketClient.getSocketId$(), { initialValue: null });
        this.isMyTurn = computed(() => this.currentPlayerId() === this.myPlayerId());

        this.playerCount = this.createPlayerCountSignal();
        this.currentPlayerName = this.createCurrentPlayerNameSignal();
        this.myPlayer = this.createMyPlayerSignal();
        this.otherPlayers = this.createOtherPlayersSignal();
        this.setupPlayerUpdateSubscriptions();
        this.setupGameInitSubscription();
        this.setupTimerSubscriptions();
    }

    private setupPlayerUpdateSubscriptions(): void {
        this.gameStateSocket
            .onCurrentPlayerChanged()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((event) => {
                const previousPlayerId = this.currentPlayerIdSignal();
                this.currentPlayerIdSignal.set(event.playerId);
                if (previousPlayerId !== event.playerId) {
                    this.resetPlayerActions();
                }
            });

        this.gameStateSocket
            .onNextPlayerChanged()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((event) => {
                this.nextPlayerIdSignal.set(event.playerId);
            });
    }

    private resetPlayerActions(): void {
        const currentPlayers = this.gamePlayerService.getPlayers();
        if (currentPlayers.length === 0) return;

        const updatedPlayers = currentPlayers.map((player) => ({
            ...player,
            actionsPerRound: this.defaultActionsPerRound,
        }));

        this.gamePlayerService.players.set(updatedPlayers);
    }

    private setupGameInitSubscription(): void {
        this.gameInitSocket
            .onGameInitialized()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((data) => {
                if (data.success && data.liveSession) {
                    this.adminId.set(data.liveSession.hostId);
                    this.sessionId.set(data.sessionId);
                    this.gameSize.set(data.liveSession.config.size);
                    const state = data.liveSession.state;
                    this.currentPlayerIdSignal.set(state.currentTurnPlayerId);
                    this.nextPlayerIdSignal.set(state.activePlayerId);
                    this.turnTimeRemaining.set(state.turnTimeRemaining);
                    this.activeParticipantCount.set(state.activeParticipantCount);
                    this.isTimerPaused.set(false);
                    this.isInitialized.set(true);
                }
            });
    }

    private createCurrentPlayerNameSignal(): Signal<string> {
        return computed(() => {
            const currentId = this.currentPlayerId();
            if (!currentId) return '—';

            const players = this.gamePlayerService.players();
            const currentPlayer = players.find((player) => player.id === currentId);
            return currentPlayer?.name ?? '—';
        });
    }

    private createPlayerCountSignal(): Signal<number> {
        return computed(() => this.gamePlayerService.players().filter((player) => !player.hasAbandoned).length);
    }

    private createMyPlayerSignal(): Signal<Player | undefined> {
        return computed(() => {
            const myId = this.myPlayerId();
            if (!myId) return undefined;

            const players = this.gamePlayerService.players();
            return players.find((player) => player.id === myId);
        });
    }

    private createOtherPlayersSignal(): Signal<Player[]> {
        return computed(() => {
            const myId = this.myPlayerId();
            const players = this.gamePlayerService.players();
            return players.filter((player) => player.id !== myId);
        });
    }

    private setupTimerSubscriptions(): void {
        this.timerSocket
            .onTimerPaused()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                this.isTimerPaused.set(true);
            });

        this.timerSocket
            .onTimerResumed()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                this.isTimerPaused.set(false);
            });
    }
}
