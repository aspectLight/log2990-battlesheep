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

const DEFAULT_TIMER = 0;
const DEFAULT_ACTIVE_PLAYER_COUNT = 0;

const EMPTY_GAME_STATE: GameStateDto = {
    gameInfo: undefined,
    timer: 0,
    activePlayerCount: 0,
    currentPlayerId: undefined,
    adminId: '',
};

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
        return this.createStateObservable((state) => state?.gameInfo);
    }

    get timer$(): Observable<number> {
        return this.createStateObservable((state) => state?.timer ?? DEFAULT_TIMER);
    }

    get activePlayerCount$(): Observable<number> {
        return this.createStateObservable((state) => state?.activePlayerCount ?? DEFAULT_ACTIVE_PLAYER_COUNT);
    }

    get currentPlayerId$(): Observable<string | undefined> {
        return this.createStateObservable((state) => state?.currentPlayerId);
    }

    get adminId$(): Observable<string | undefined> {
        return this.createStateObservable((state) => state?.adminId);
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
            throw new Error(`Failed to set up socket listeners: ${err}`);
        }
    }

    private setupGameInfoListener(): void {
        this.socketClient.on(GAME_STATE_EVENTS.info, (result: GameInfoResult) => {
            try {
                this.updateState({ gameInfo: result });
            } catch (err) {
                throw new Error(`Failed to process game info event: ${err}`);
            }
        });
    }

    private setupCurrentPlayerListener(): void {
        this.socketClient.on(GAME_STATE_EVENTS.currentPlayer, (result: GameCurrentPlayerResult) => {
            try {
                this.updateState({ currentPlayerId: result.playerId });
            } catch (err) {
                throw new Error(`Failed to process current player event: ${err}`);
            }
        });
    }

    private setupTimerListener(): void {
        this.socketClient.on(GAME_STATE_EVENTS.turnTimer, (result: GameTurnTimerResult) => {
            try {
                this.updateState({ timer: result.timeRemaining });
            } catch (err) {
                throw new Error(`Failed to process turn timer event: ${err}`);
            }
        });
    }

    private setupGameEndedListener(): void {
        this.socketClient.on(GAME_STATE_EVENTS.ended, () => {
            try {
                this.resetState();
            } catch (err) {
                throw new Error(`Failed to process game ended event: ${err}`);
            }
        });
    }

    private setupActivePlayerCountListener(): void {
        this.socketClient.on(GAME_STATE_EVENTS.activePlayerCount, (result: GameActivePlayerCountResult) => {
            try {
                this.updateState({ activePlayerCount: result.count });
            } catch (err) {
                throw new Error(`Failed to process active player count event: ${err}`);
            }
        });
    }

    private updateState(partialState: Partial<GameStateDto>): void {
        const currentState = this.state.value ?? EMPTY_GAME_STATE;
        this.state.next({
            ...currentState,
            ...partialState,
        });
    }

    private createStateObservable<T>(selector: (state: GameStateDto | undefined) => T): Observable<T> {
        return this.state.pipe(map(selector), distinctUntilChanged(), shareReplay(1), takeUntil(this.destroy$));
    }
}
