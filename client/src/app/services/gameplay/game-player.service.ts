import { inject, Injectable, OnDestroy } from '@angular/core';
import { GameCanvasRendererService } from '@app/services/rendering/game-canvas-renderer.service';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { PlayerDto } from '@app/shared/interfaces/player/player-info-dto.interface';
import { PlayerMapper } from '@app/shared/utils/player-mapper';
import { Avatar } from '@shared/enums/avatar.enum';
import { BehaviorSubject, EMPTY, map, Observable, Subject, takeUntil } from 'rxjs';
import { MoveResponse, PlayerGateway } from './gateway/player.gateway';

export interface Player {
    readonly id: string;
    readonly name: string;
    position: Position;
    readonly avatar: Avatar;
}

@Injectable({
    providedIn: 'root',
})
export class GamePlayerService implements OnDestroy {
    private readonly playersSubject = new BehaviorSubject<Player[]>([]);
    private readonly currentPlayerSubject = new BehaviorSubject<Player | undefined>(undefined);
    private readonly destroy$ = new Subject<void>();
    private readonly movementInterval = 150;
    private readonly dirtyPositionsSubject = new Subject<Position>();

    private readonly playerGateway = inject(PlayerGateway);
    private readonly canvasRenderer = inject(GameCanvasRendererService);

    constructor() {
        this.initializePlayerSubscriptions();
        this.initializeDirtyPositionsSubscription();
    }

    get players$(): Observable<Player[]> {
        return this.playersSubject.asObservable();
    }

    get currentPlayer$(): Observable<Player | undefined> {
        return this.currentPlayerSubject.asObservable();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
        this.playersSubject.complete();
        this.currentPlayerSubject.complete();
        this.dirtyPositionsSubject.complete();
    }

    updatePosition(player: Player, newPosition: Position): void {
        if (!player) return;

        this.markPositionAsDirty(player.position);

        this.playerGateway
            .move(newPosition)
            .pipe(takeUntil(this.destroy$))
            .subscribe({
                next: (response: MoveResponse) => {
                    if (response.path && response.path.length > 0) {
                        this.animatePlayerMovement(player, response.path);
                    }
                },
                error: () => {
                    return EMPTY;
                },
            });
    }

    markPositionsAsDirty(positions: Position[]): void {
        positions.forEach((position) => this.dirtyPositionsSubject.next(position));
    }

    markPositionAsDirty(position: Position): void {
        this.dirtyPositionsSubject.next(position);
    }

    endTurn(): void {
        this.playerGateway.endTurn().subscribe();
    }

    abandonGame(): void {
        this.playerGateway.abandonGame().subscribe();
    }

    getPlayers(): Observable<Player[]> {
        return this.players$;
    }

    getCurrentPlayer(): Observable<Player | undefined> {
        return this.currentPlayer$;
    }

    getCurrentPlayerId(): Observable<string | undefined> {
        return this.playerGateway.currentPlayer$.pipe(
            map((player) => player?.id),
            takeUntil(this.destroy$),
        );
    }

    private initializePlayerSubscriptions(): void {
        this.playerGateway.players$
            .pipe(
                map((playerDtos: PlayerDto[]) => playerDtos.map(PlayerMapper.toPlayer)),
                takeUntil(this.destroy$),
            )
            .subscribe((players: Player[]) => {
                this.playersSubject.next(players);
            });

        this.playerGateway.currentPlayer$
            .pipe(
                map((playerDto) => (playerDto ? PlayerMapper.toPlayer(playerDto) : undefined)),
                takeUntil(this.destroy$),
            )
            .subscribe((currentPlayer: Player | undefined) => {
                this.currentPlayerSubject.next(currentPlayer);
            });
    }

    private initializeDirtyPositionsSubscription(): void {
        const dirtyPositionsSet = new Set<Position>();

        this.dirtyPositionsSubject.pipe(takeUntil(this.destroy$)).subscribe((position) => {
            dirtyPositionsSet.add(position);

            requestAnimationFrame(() => {
                if (dirtyPositionsSet.size > 0) {
                    this.canvasRenderer.updateDirtyPositions(new Set(dirtyPositionsSet));
                    dirtyPositionsSet.clear();
                }
            });
        });
    }

    private animatePlayerMovement(player: Player, path: Position[]): void {
        if (path.length === 0) return;

        let currentPathIndex = 0;
        let timeoutId: ReturnType<typeof setTimeout>;

        this.canvasRenderer.updatePathPositions(path);

        const moveToNextPosition = () => {
            if (currentPathIndex >= path.length) {
                return;
            }

            const nextPosition = path[currentPathIndex];
            const oldPosition = { ...player.position };

            player.position = nextPosition;

            this.markPositionAsDirty(oldPosition);
            this.markPositionAsDirty(nextPosition);

            currentPathIndex++;

            if (currentPathIndex < path.length) {
                timeoutId = setTimeout(moveToNextPosition, this.movementInterval);
            } else {
                this.canvasRenderer.updatePathPositions([]);
            }
        };

        moveToNextPosition();

        this.destroy$.pipe(takeUntil(this.destroy$)).subscribe(() => {
            if (timeoutId) {
                clearTimeout(timeoutId);
            }
        });
    }
}
