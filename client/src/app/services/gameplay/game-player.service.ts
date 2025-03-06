import { inject, Injectable, OnDestroy } from '@angular/core';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { PlayerDto } from '@app/shared/interfaces/player/player-info-dto.interface';
import { PlayerMapper } from '@app/shared/utils/player-mapper';
import { Avatar } from '@shared/enums/avatar.enum';
import { BehaviorSubject, map, Observable, Subject, takeUntil } from 'rxjs';
import { PlayerGateway } from './gateway/player.gateway';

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

    // For mock testing without server - set to true to use mock functionality
    private readonly useMockData = true;

    private readonly playerGateway = inject(PlayerGateway);

    constructor() {
        if (this.useMockData) {
            this.initializeMockData();
        } else {
            this.initializePlayerSubscriptions();
        }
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
        console.log(player, newPosition);
        if (!player) return;

        this.markPositionAsDirty(player.position);

        if (this.useMockData) {
            // Mock implementation - generate a path and animate directly
            const path = this.generatePathToPosition(player.position, newPosition);
            this.animatePlayerMovement(player, path);
            return;
        }

        // Original implementation with server communication
        /*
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
        */
    }

    markPositionsAsDirty(positions: Position[]): void {
        positions.forEach((position) => this.dirtyPositionsSubject.next(position));
    }

    markPositionAsDirty(position: Position): void {
        console.log(position);
        this.dirtyPositionsSubject.next(position);
    }

    endTurn(): void {
        if (this.useMockData) {
            // Mock implementation - rotate current player
            this.mockRotateCurrentPlayer();
            return;
        }

        // Original implementation
        // this.playerGateway.endTurn().subscribe();
    }

    abandonGame(): void {
        if (this.useMockData) {
            // Mock implementation - just reset data
            this.initializeMockData();
            return;
        }

        // Original implementation
        // this.playerGateway.abandonGame().subscribe();
    }

    getPlayers(): Observable<Player[]> {
        return this.players$;
    }

    getCurrentPlayer(): Observable<Player | undefined> {
        return this.currentPlayer$;
    }

    getCurrentPlayerId(): Observable<string | undefined> {
        if (this.useMockData) {
            // Mock implementation
            return this.currentPlayer$.pipe(map((player) => player?.id));
        }

        // Original implementation
        return this.currentPlayer$.pipe(map((player) => player?.id));
    }

    getDirtyPositions(): Observable<Position> {
        return this.dirtyPositionsSubject.asObservable();
    }

    getPlayerAtPosition(position: Position): Player | undefined {
        const players = this.playersSubject.getValue();
        return players.find((player) => player.position.row === position.row && player.position.col === position.col);
    }

    // Added mock methods
    private initializeMockData(): void {
        // Create mock players
        const players: Player[] = [
            {
                id: '1',
                name: 'Player 1',
                position: { row: 0, col: 0 },
                avatar: Avatar.BlueWarrior,
            },
            {
                id: '2',
                name: 'Player 2',
                position: { row: 0, col: 7 },
                avatar: Avatar.RedWarrior,
            },
            {
                id: '3',
                name: 'Player 3',
                position: { row: 7, col: 0 },
                avatar: Avatar.GoblinTorch,
            },
            {
                id: '4',
                name: 'Player 4',
                position: { row: 7, col: 7 },
                avatar: Avatar.YellowWarrior,
            },
        ];

        // Update the players subject
        this.playersSubject.next(players);

        // Set the first player as the current player
        this.currentPlayerSubject.next(players[0]);

        // Mark all player positions as dirty to ensure they're drawn initially
        for (const player of players) {
            this.markPositionAsDirty(player.position);
        }
    }

    private mockRotateCurrentPlayer(): void {
        const players = this.playersSubject.getValue();
        const currentPlayer = this.currentPlayerSubject.getValue();

        if (!currentPlayer || players.length === 0) return;

        const currentIndex = players.findIndex((p) => p.id === currentPlayer.id);
        const nextIndex = (currentIndex + 1) % players.length;

        this.currentPlayerSubject.next(players[nextIndex]);
    }

    private generatePathToPosition(start: Position, end: Position): Position[] {
        const path: Position[] = [];
        const currentPos = { ...start };

        // Simple path generation - first move horizontally, then vertically
        // Add starting position
        path.push({ ...currentPos });

        // Move horizontally
        while (currentPos.col !== end.col) {
            if (currentPos.col < end.col) {
                currentPos.col++;
            } else {
                currentPos.col--;
            }
            path.push({ ...currentPos });
        }

        // Move vertically
        while (currentPos.row !== end.row) {
            if (currentPos.row < end.row) {
                currentPos.row++;
            } else {
                currentPos.row--;
            }
            path.push({ ...currentPos });
        }

        return path;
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

    private animatePlayerMovement(player: Player, path: Position[]): void {
        if (path.length === 0) return;

        let currentPathIndex = 0;
        let timeoutId: ReturnType<typeof setTimeout>;

        // Clean up the timeout if the service is destroyed
        const cleanupSubscription = this.destroy$.subscribe(() => {
            if (timeoutId) {
                clearTimeout(timeoutId);
            }
        });

        const moveToNextPosition = () => {
            if (currentPathIndex >= path.length) {
                // Animation complete
                cleanupSubscription.unsubscribe();
                return;
            }

            const nextPosition = path[currentPathIndex];

            // Mark the current position as dirty before updating
            this.markPositionAsDirty(player.position);

            // Update the player's position
            player.position = nextPosition;

            // Mark the new position as dirty too
            this.markPositionAsDirty(nextPosition);

            // Update the players array (since we modified a player)
            const currentPlayers = this.playersSubject.getValue();
            this.playersSubject.next([...currentPlayers]);

            currentPathIndex++;
            timeoutId = setTimeout(moveToNextPosition, this.movementInterval);
        };

        moveToNextPosition();
    }
}
