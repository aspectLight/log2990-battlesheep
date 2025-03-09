import { Injectable, OnDestroy } from '@angular/core';
import { SocketClientService } from '@app/services/core/socket/socket-client.service';
import { GAME_STATE_EVENTS, GamePlayersResult, PlayerDto } from '@common/dto/events/game-state-events';
import {
    AvailablePositionsRequest,
    AvailablePositionsResult,
    PLAYER_ACTION_EVENTS,
    PlayerMoveRequest,
    PlayerMoveResult,
} from '@common/dto/events/player-action-events';
import { PositionDto } from '@common/dto/shared/position.dto';
import { BehaviorSubject, Observable, Subject, combineLatest, distinctUntilChanged, map, of, shareReplay, takeUntil } from 'rxjs';
import { GameStateGateway } from './game-state.gateway';

@Injectable({
    providedIn: 'root',
})
export class PlayerGateway implements OnDestroy {
    private readonly players: BehaviorSubject<PlayerDto[]>;
    private readonly destroy$: Subject<void>;
    private readonly userId: BehaviorSubject<string | undefined>;
    private isMyTurnCache = false;

    constructor(
        private readonly socketClient: SocketClientService,
        private readonly gameStateGateway: GameStateGateway,
    ) {
        this.setupSocketListeners();
        this.destroy$ = new Subject<void>();
        this.players = new BehaviorSubject<PlayerDto[]>([]);
        this.userId = new BehaviorSubject<string | undefined>(undefined);
    }

    get players$(): Observable<PlayerDto[]> {
        return this.players.pipe(
            distinctUntilChanged((a, b) => a.length === b.length && a.every((player, i) => player.id === b[i].id)),
            shareReplay(1),
            takeUntil(this.destroy$),
        );
    }

    get currentPlayer$(): Observable<PlayerDto | undefined> {
        return combineLatest({
            players: this.players$,
            currentPlayerId: this.gameStateGateway.currentPlayerId$,
        }).pipe(
            map(({ players, currentPlayerId }) => {
                if (!currentPlayerId) return undefined;
                return players.find((p) => p.id === currentPlayerId);
            }),
            distinctUntilChanged((a, b) => a?.id === b?.id),
            shareReplay(1),
            takeUntil(this.destroy$),
        );
    }

    get isCurrentPlayerAdmin$(): Observable<boolean> {
        return combineLatest({
            currentPlayerId: this.gameStateGateway.currentPlayerId$,
            adminId: this.gameStateGateway.adminId$,
        }).pipe(
            map(({ currentPlayerId, adminId }) => {
                if (!currentPlayerId || !adminId) return false;
                return currentPlayerId === adminId;
            }),
            distinctUntilChanged(),
            shareReplay(1),
            takeUntil(this.destroy$),
        );
    }

    get isMyTurn$(): Observable<boolean> {
        return combineLatest({
            currentPlayerId: this.gameStateGateway.currentPlayerId$,
            userId: this.userId.asObservable(),
        }).pipe(
            map(({ currentPlayerId, userId }) => {
                if (!currentPlayerId || !userId) return false;
                return currentPlayerId === userId;
            }),
            distinctUntilChanged(),
            shareReplay(1),
            takeUntil(this.destroy$),
        );
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
        this.players.complete();
    }

    setUserId(id: string): void {
        this.userId.next(id);
        this.isMyTurn$.subscribe((isMyTurn) => {
            this.isMyTurnCache = isMyTurn;
        });
    }

    getUserId(): string | undefined {
        return this.userId.value;
    }

    isMyTurn(): boolean {
        return this.isMyTurnCache;
    }

    endTurn(): Observable<boolean> {
        return this.socketClient.sendObservable<string, undefined, boolean>(PLAYER_ACTION_EVENTS.endTurn, undefined);
    }

    abandonGame(): Observable<boolean> {
        return this.socketClient.sendObservable<string, undefined, boolean>(PLAYER_ACTION_EVENTS.abandon, undefined);
    }

    move(newPosition: PositionDto): Observable<PlayerMoveResult> {
        if (!this.isMyTurnCache) {
            return of({ success: false, path: [], availablePositions: [] });
        }

        const request: PlayerMoveRequest = { newPosition };
        return this.socketClient.sendObservable<string, PlayerMoveRequest, PlayerMoveResult>(PLAYER_ACTION_EVENTS.move, request);
    }

    getAvailablePositions(currentPosition: PositionDto): Observable<PositionDto[]> {
        if (!this.isMyTurnCache) {
            return of([]);
        }

        const request: AvailablePositionsRequest = { currentPosition };
        return this.socketClient
            .sendObservable<string, AvailablePositionsRequest, AvailablePositionsResult>(PLAYER_ACTION_EVENTS.getAvailablePositions, request)
            .pipe(map((result) => result.availablePositions));
    }

    resetState(): void {
        this.players.next([]);
    }

    private setupSocketListeners(): void {
        this.setupPlayersListener();
        this.setupGameEndedListener();
    }

    private setupPlayersListener(): void {
        this.socketClient.on(GAME_STATE_EVENTS.players, (result: GamePlayersResult) => {
            try {
                this.players.next(result.players);
            } catch (err) {
                throw new Error(`Failed to process players update: ${err}`);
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
}
