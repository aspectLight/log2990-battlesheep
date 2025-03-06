import { Injectable, OnDestroy } from '@angular/core';
import { SocketClientService } from '@app/services/communication/socket-client.service';
import {
    GAME_STATE_EVENTS,
    GameStateActivePlayerCountPayload,
    GameStateCurrentPlayerPayload,
    GameStateInfoPayload,
    GameStateTurnTimerPayload,
} from '@app/shared/events/game-state-events';
import { GameInfoDto } from '@app/shared/interfaces/game/game-info-dto.interface';
import { BehaviorSubject, Observable, Subject, distinctUntilChanged, map, shareReplay, takeUntil } from 'rxjs';

export interface GameStateDto {
    gameInfo?: GameInfoDto;
    timer: number;
    activePlayerCount: number;
    currentPlayerId?: string;
    adminId: string;
}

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
        return this.state.pipe(
            map((state) => state?.gameInfo),
            distinctUntilChanged(),
            shareReplay(1),
            takeUntil(this.destroy$),
        );
    }

    get timer$(): Observable<number> {
        return this.state.pipe(
            map((state) => state?.timer ?? 0),
            distinctUntilChanged(),
            shareReplay(1),
            takeUntil(this.destroy$),
        );
    }

    get activePlayerCount$(): Observable<number> {
        return this.state.pipe(
            map((state) => state?.activePlayerCount ?? 0),
            distinctUntilChanged(),
            shareReplay(1),
            takeUntil(this.destroy$),
        );
    }

    get currentPlayerId$(): Observable<string | undefined> {
        return this.state.pipe(
            map((state) => state?.currentPlayerId),
            distinctUntilChanged(),
            shareReplay(1),
            takeUntil(this.destroy$),
        );
    }

    get adminId$(): Observable<string | undefined> {
        return this.state.pipe(
            map((state) => state?.adminId),
            distinctUntilChanged(),
            shareReplay(1),
            takeUntil(this.destroy$),
        );
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
        this.state.complete();
    }

    resetState(): void {
        this.state.next(undefined);
    }

    private setupSocketListeners(): void {
        this.setupGameInfoListener();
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
            timer: 0,
            activePlayerCount: 0,
            currentPlayerId: undefined,
            adminId: '',
        };
    }
}
