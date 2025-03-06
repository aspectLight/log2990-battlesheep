import { Injectable, OnDestroy } from '@angular/core';
import { SocketClientService } from '@app/services/communication/socket-client.service';
import { GameStateGateway } from '@app/services/gameplay/gateway/game-state.gateway';
import { GAME_STATE_EVENTS, GameStatePlayersPayload } from '@app/shared/events/game-state-events';
import { PLAYER_ACTION_EVENTS, PlayerActionMovePayload, PlayerActionToggleDoorPayload } from '@app/shared/events/player-action-events';
import { PlayerDto } from '@app/shared/interfaces/player/player-info-dto.interface';
import { Position } from '@shared/interfaces/common/position.interface';
import { BehaviorSubject, Observable, Subject, catchError, combineLatest, distinctUntilChanged, map, of, shareReplay, takeUntil } from 'rxjs';
export interface MoveResponse {
    success: boolean;
    path?: Position[];
}

@Injectable({
    providedIn: 'root',
})
export class PlayerGateway implements OnDestroy {
    private readonly players = new BehaviorSubject<PlayerDto[]>([]);
    private readonly destroy$ = new Subject<void>();

    constructor(
        private readonly socketClient: SocketClientService,
        private readonly gameStateGateway: GameStateGateway,
    ) {
        this.setupSocketListeners();
    }

    get players$(): Observable<PlayerDto[]> {
        return this.players.pipe(
            distinctUntilChanged((a, b) => a.length === b.length && a.every((player, i) => player.id === b[i].id)),
            shareReplay(1),
            takeUntil(this.destroy$),
        );
    }

    get currentPlayer$(): Observable<PlayerDto | undefined> {
        return combineLatest([this.players$, this.gameStateGateway.currentPlayerId$]).pipe(
            map(([players, currentPlayerId]) => {
                if (!currentPlayerId) return undefined;
                return players.find((p) => p.id === currentPlayerId);
            }),
            distinctUntilChanged((a, b) => a?.id === b?.id),
            shareReplay(1),
            takeUntil(this.destroy$),
        );
    }

    get isCurrentPlayerAdmin$(): Observable<boolean> {
        return combineLatest([this.gameStateGateway.currentPlayerId$, this.gameStateGateway.adminId$]).pipe(
            map(([currentPlayerId, adminId]) => {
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
            this.socketClient.send(PLAYER_ACTION_EVENTS.endTurn, undefined, (success: boolean) => {
                observer.next(success);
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
            this.socketClient.send(PLAYER_ACTION_EVENTS.abandon, undefined, (success: boolean) => {
                observer.next(success);
                observer.complete();
            });
        }).pipe(
            catchError((err) => {
                this.logError('Error abandoning game', err);
                return of(false);
            }),
        );
    }

    move(newPosition: Position): Observable<MoveResponse> {
        const payload: PlayerActionMovePayload = { newPosition };

        return new Observable<MoveResponse>((observer) => {
            this.socketClient.send<typeof PLAYER_ACTION_EVENTS.move, MoveResponse>(PLAYER_ACTION_EVENTS.move, payload, (response) => {
                observer.next(response);
                observer.complete();
            });
        }).pipe(
            catchError((err) => {
                this.logError('Error moving player', err);
                return of({ success: false });
            }),
        );
    }

    toggleDoor(position: Position): Observable<boolean> {
        const payload: PlayerActionToggleDoorPayload = { position };

        return new Observable<boolean>((observer) => {
            this.socketClient.send(PLAYER_ACTION_EVENTS.toggleDoor, payload, (success: boolean) => {
                observer.next(success);
                observer.complete();
            });
        }).pipe(
            catchError((err) => {
                this.logError('Error toggling door', err);
                return of(false);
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
        this.socketClient.on(GAME_STATE_EVENTS.players, (payload: GameStatePlayersPayload) => {
            this.players.next(payload.players);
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
