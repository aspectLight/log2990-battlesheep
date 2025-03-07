import { Injectable, OnDestroy } from '@angular/core';
import { SocketClientService } from '@app/services/core/socket/socket-client.service';
import { GameInfo } from '@app/shared/interfaces/sprint2';
import {
    GAME_STATE_EVENTS,
    GameActivePlayerCountResult,
    GameCurrentPlayerResult,
    GameInfoResult,
    GameStateDto,
    GameTurnTimerResult,
} from '@common/dto/events/game-state-events';
import { BehaviorSubject, Observable, Subject, distinctUntilChanged, map, shareReplay, takeUntil } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class GameStateGateway implements OnDestroy {
    private readonly state: BehaviorSubject<GameStateDto | undefined>;
    private readonly destroy$: Subject<void>;

    constructor(private readonly socketClient: SocketClientService) {
        this.state = new BehaviorSubject<GameStateDto | undefined>(undefined);
        this.destroy$ = new Subject<void>();
        this.setupSocketListeners();
    }

    get gameInfo$(): Observable<GameInfo | undefined> {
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
        try {
            this.setupGameInfoListener();
            this.setupCurrentPlayerListener();
            this.setupTimerListener();
            this.setupGameEndedListener();
            this.setupActivePlayerCountListener();
        } catch (err) {
            this.logError('Error setting up socket listeners', err);
        }
    }

    private setupGameInfoListener(): void {
        this.socketClient.on(GAME_STATE_EVENTS.info, (result: GameInfoResult) => {
            try {
                this.updateState({ gameInfo: result });
            } catch (err) {
                this.logError('Error handling game info event', err);
            }
        });
    }

    private setupCurrentPlayerListener(): void {
        this.socketClient.on(GAME_STATE_EVENTS.currentPlayer, (result: GameCurrentPlayerResult) => {
            try {
                this.updateState({ currentPlayerId: result.playerId });
            } catch (err) {
                this.logError('Error handling current player event', err);
            }
        });
    }

    private setupTimerListener(): void {
        this.socketClient.on(GAME_STATE_EVENTS.turnTimer, (result: GameTurnTimerResult) => {
            try {
                this.updateState({ timer: result.timeRemaining });
            } catch (err) {
                this.logError('Error handling turn timer event', err);
            }
        });
    }

    private setupGameEndedListener(): void {
        this.socketClient.on(GAME_STATE_EVENTS.ended, () => {
            try {
                this.resetState();
            } catch (err) {
                this.logError('Error handling game ended event', err);
            }
        });
    }

    private setupActivePlayerCountListener(): void {
        this.socketClient.on(GAME_STATE_EVENTS.activePlayerCount, (result: GameActivePlayerCountResult) => {
            try {
                this.updateState({ activePlayerCount: result.count });
            } catch (err) {
                this.logError('Error handling active player count event', err);
            }
        });
    }

    private updateState(partialState: Partial<GameStateDto>): void {
        try {
            const currentState = this.state.value ?? this.createEmptyState();
            this.state.next({
                ...currentState,
                ...partialState,
            });
        } catch (err) {
            this.logError('Error updating state', err);
        }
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

    private logError(message: string, error: unknown): void {
        // eslint-disable-next-line no-console
        console.error(message, error);
    }
}
