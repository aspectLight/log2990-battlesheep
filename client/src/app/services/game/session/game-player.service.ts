import { inject, Injectable, OnDestroy, signal, WritableSignal } from '@angular/core';
import { PlayerGateway } from '@app/services/gateway/player.gateway';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { Player } from '@app/shared/interfaces/sprint2';
import { PlayerMapper } from '@app/shared/utils/player-mapper';
import { PlayerDto } from '@common/dto/events/game-state-events';
import { PlayerMoveResult } from '@common/dto/events/player-action-events';
import { catchError, Observable, of, Subject, takeUntil } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class GamePlayerService implements OnDestroy {
    readonly dirtyPositions: WritableSignal<Set<Position>>;

    private readonly currentPlayer: WritableSignal<Player | undefined>;
    private readonly players: WritableSignal<Player[]>;
    private readonly destroy$: Subject<void>;
    private readonly playerGateway = inject(PlayerGateway);

    constructor() {
        this.dirtyPositions = signal<Set<Position>>(new Set());
        this.currentPlayer = signal<Player | undefined>(undefined);
        this.players = signal<Player[]>([]);
        this.destroy$ = new Subject<void>();

        try {
            this.initializePlayerSubscriptions();
        } catch (err) {
            this.logError('Error initializing game player service', err);
        }
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    updatePosition(player: Player, newPosition: Position): Observable<PlayerMoveResult> {
        if (!player) {
            return of({ success: false });
        }

        try {
            this.markPositionAsDirty(player.position);
            return this.playerGateway.move(newPosition).pipe(
                catchError((err) => {
                    this.logError('Error updating player position', err);
                    return of({ success: false });
                }),
            );
        } catch (err) {
            this.logError('Error in updatePosition', err);
            return of({ success: false });
        }
    }

    endTurn(): Observable<boolean> {
        try {
            return this.playerGateway.endTurn().pipe(
                catchError((err) => {
                    this.logError('Error ending turn', err);
                    return of(false);
                }),
            );
        } catch (err) {
            this.logError('Error in endTurn', err);
            return of(false);
        }
    }

    abandonGame(): Observable<boolean> {
        try {
            return this.playerGateway.abandonGame().pipe(
                catchError((err) => {
                    this.logError('Error abandoning game', err);
                    return of(false);
                }),
            );
        } catch (err) {
            this.logError('Error in abandonGame', err);
            return of(false);
        }
    }

    getPlayers(): Player[] {
        return this.players();
    }

    getCurrentPlayer(): Player | undefined {
        return this.currentPlayer();
    }

    getCurrentPlayerId(): string | undefined {
        return this.currentPlayer()?.id;
    }

    getPlayerAtPosition(position: Position): Player | undefined {
        return this.players().find((player) => player.position.row === position.row && player.position.col === position.col);
    }

    private markPositionAsDirty(position: Position): void {
        try {
            this.dirtyPositions.update((currentPositions) => {
                const newPositions = new Set(currentPositions);
                newPositions.add(position);
                return newPositions;
            });
        } catch (err) {
            this.logError('Error marking position as dirty', err);
        }
    }

    private initializePlayerSubscriptions(): void {
        try {
            this.setupPlayersSubscription();
            this.setupCurrentPlayerSubscription();
        } catch (err) {
            this.logError('Error initializing player subscriptions', err);
        }
    }

    private setupPlayersSubscription(): void {
        this.playerGateway.players$
            .pipe(
                takeUntil(this.destroy$),
                catchError((err) => {
                    this.logError('Error in players subscription', err);
                    return of([]);
                }),
            )
            .subscribe((playerDtos: PlayerDto[]) => {
                try {
                    this.updatePlayersFromDtos(playerDtos);
                } catch (err) {
                    this.logError('Error setting players from DTOs', err);
                }
            });
    }

    private setupCurrentPlayerSubscription(): void {
        this.playerGateway.currentPlayer$
            .pipe(
                takeUntil(this.destroy$),
                catchError((err) => {
                    this.logError('Error in current player subscription', err);
                    return of(undefined);
                }),
            )
            .subscribe((playerDto: PlayerDto | undefined) => {
                try {
                    this.updateCurrentPlayerFromDto(playerDto);
                } catch (err) {
                    this.logError('Error setting current player from DTO', err);
                }
            });
    }

    private updatePlayersFromDtos(playerDtos: PlayerDto[]): void {
        this.players.set(playerDtos.map(PlayerMapper.toPlayer));
    }

    private updateCurrentPlayerFromDto(playerDto: PlayerDto | undefined): void {
        this.currentPlayer.set(playerDto ? PlayerMapper.toPlayer(playerDto) : undefined);
    }

    private logError(message: string, error: unknown): void {
        // eslint-disable-next-line no-console
        console.error(message, error);
    }
}
