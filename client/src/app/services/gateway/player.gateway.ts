import { Injectable, OnDestroy } from '@angular/core';
import { SocketClientService } from '@app/services/core/socket/socket-client.service';
import { GAME_STATE_EVENTS, GamePlayersResult, PlayerDto } from '@common/dto/events/game-state-events';
import { PLAYER_ACTION_EVENTS, PlayerMoveRequest, PlayerMoveResult } from '@common/dto/events/player-action-events';
import { Position } from '@shared/interfaces/common/position.interface';
import { BehaviorSubject, Observable, Subject, catchError, combineLatest, distinctUntilChanged, map, of, shareReplay, takeUntil } from 'rxjs';
import { GameStateGateway } from './game-state.gateway';

@Injectable({
    providedIn: 'root',
})
export class PlayerGateway implements OnDestroy {
    private readonly players: BehaviorSubject<PlayerDto[]>;
    private readonly destroy$: Subject<void>;

    constructor(
        private readonly socketClient: SocketClientService,
        private readonly gameStateGateway: GameStateGateway,
    ) {
        this.setupSocketListeners();
        this.destroy$ = new Subject<void>();
        this.players = new BehaviorSubject<PlayerDto[]>([]);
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

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
        this.players.complete();
    }

    endTurn(): Observable<boolean> {
        return new Observable<boolean>((observer) => {
            this.socketClient.send(PLAYER_ACTION_EVENTS.endTurn, undefined, (result: boolean) => {
                observer.next(result);
                observer.complete();
            });
        }).pipe(
            catchError((err) => {
                this.logError('Error ending turn', err);
                return of(false);
            }),
        );
    }

    abandonGame(): Observable<boolean> {
        return new Observable<boolean>((observer) => {
            this.socketClient.send(PLAYER_ACTION_EVENTS.abandon, undefined, (result: boolean) => {
                observer.next(result);
                observer.complete();
            });
        }).pipe(
            catchError((err) => {
                this.logError('Error abandoning game', err);
                return of(false);
            }),
        );
    }

    move(newPosition: Position): Observable<PlayerMoveResult> {
        const request: PlayerMoveRequest = { newPosition };

        return new Observable<PlayerMoveResult>((observer) => {
            this.socketClient.send(PLAYER_ACTION_EVENTS.move, request, (result: PlayerMoveResult) => {
                observer.next(result);
                observer.complete();
            });
        }).pipe(
            catchError((err) => {
                this.logError('Error moving player', err);
                return of({ success: false });
            }),
        );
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
            this.players.next(result.players);
        });
    }

    private setupGameEndedListener(): void {
        this.socketClient.on(GAME_STATE_EVENTS.ended, () => {
            this.resetState();
        });
    }

    private logError(message: string, error: unknown): void {
        // eslint-disable-next-line no-console
        console.error(message, error);
    }
}
