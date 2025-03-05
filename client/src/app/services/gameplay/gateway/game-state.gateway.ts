import { Injectable, OnDestroy } from '@angular/core';
import { SocketClientService } from '@app/services/communication/socket-client.service';
import {
    GAME_STATE_EVENTS,
    GameStateActivePlayerCountPayload,
    GameStateCurrentPlayerPayload,
    GameStateInfoPayload,
    GameStatePlayersPayload,
    GameStateTurnTimerPayload,
} from '@app/shared/events/game-state-events';
import { GameInfoDto } from '@app/shared/interfaces/game/game-info-dto.interface';
import { GameStateDto } from '@app/shared/interfaces/game/game-state-dto.interface';
import { PlayerInfoDto } from '@app/shared/interfaces/player/player-info-dto.interface';
import { BehaviorSubject, Observable, Subject, map } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class GameStateGateway implements OnDestroy {
    private readonly state = new BehaviorSubject<GameStateDto | undefined>(undefined);
    private readonly destroy$ = new Subject<void>();

    constructor(private readonly socketClient: SocketClientService) {
        this.setupSocketListeners();
    }

    get gameInfo$(): Observable<GameInfoDto | undefined> {
        return this.state.pipe(map((state) => state?.gameInfo));
    }

    get players$(): Observable<PlayerInfoDto[]> {
        return this.state.pipe(map((state) => state?.players ?? []));
    }

    get currentPlayerId$(): Observable<string | undefined> {
        return this.state.pipe(map((state) => state?.currentPlayerId));
    }

    get currentPlayer$(): Observable<PlayerInfoDto | undefined> {
        return this.state.pipe(
            map((state) => {
                if (!state?.currentPlayerId || !state?.players) return undefined;
                return state.players.find((p) => p.id === state.currentPlayerId);
            }),
        );
    }

    get adminId$(): Observable<string | undefined> {
        return this.state.pipe(map((state) => state?.adminId));
    }

    get timer$(): Observable<number> {
        return this.state.pipe(map((state) => state?.timer ?? 0));
    }

    get activePlayerCount$(): Observable<number> {
        return this.state.pipe(map((state) => state?.activePlayerCount ?? 0));
    }

    resetState(): void {
        this.state.next(undefined);
    }

    cleanup(): void {
        this.resetState();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
        this.cleanup();
    }

    private setupSocketListeners(): void {
        this.setupGameInfoListener();
        this.setupPlayersListener();
        this.setupCurrentPlayerListener();
        this.setupTimerListener();
        this.setupGameEndedListener();
        this.setupActivePlayerCountListener();
    }

    private setupGameInfoListener(): void {
        this.socketClient.on(GAME_STATE_EVENTS.info, (payload: GameStateInfoPayload) => {
            this.updateState({ gameInfo: payload });
        });
    }

    private setupPlayersListener(): void {
        this.socketClient.on(GAME_STATE_EVENTS.players, (payload: GameStatePlayersPayload) => {
            this.updateState({ players: payload.players });
        });
    }

    private setupCurrentPlayerListener(): void {
        this.socketClient.on(GAME_STATE_EVENTS.currentPlayer, (payload: GameStateCurrentPlayerPayload) => {
            this.updateState({ currentPlayerId: payload.playerId });
        });
    }

    private setupTimerListener(): void {
        this.socketClient.on(GAME_STATE_EVENTS.turnTimer, (payload: GameStateTurnTimerPayload) => {
            this.updateState({ timer: payload.timeRemaining });
        });
    }

    private setupGameEndedListener(): void {
        this.socketClient.on(GAME_STATE_EVENTS.ended, () => {
            this.resetState();
        });
    }

    private setupActivePlayerCountListener(): void {
        this.socketClient.on(GAME_STATE_EVENTS.activePlayerCount, (payload: GameStateActivePlayerCountPayload) => {
            this.updateState({ activePlayerCount: payload.count });
        });
    }

    private updateState(partialState: Partial<GameStateDto>): void {
        const currentState = this.state.value ?? this.createEmptyState();
        this.state.next({
            ...currentState,
            ...partialState,
        });
    }

    private createEmptyState(): GameStateDto {
        return {
            gameInfo: undefined,
            players: [],
            currentPlayerId: undefined,
            timer: 0,
            activePlayerCount: 0,
            adminId: '',
        };
    }
}
