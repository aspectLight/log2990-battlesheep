import { inject, Injectable, OnDestroy, signal } from '@angular/core';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { PlayerDto } from '@app/shared/interfaces/player/player-info-dto.interface';
import { PlayerMapper } from '@app/shared/utils/player-mapper';
import { Avatar } from '@shared/enums/avatar.enum';
import { Subject, takeUntil } from 'rxjs';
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
    readonly players = signal<Player[]>([]);
    readonly currentPlayer = signal<Player | undefined>(undefined);
    readonly dirtyPositions = signal<Set<Position>>(new Set());

    private readonly destroy$ = new Subject<void>();
    private readonly movementInterval = 150;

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

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    updatePosition(player: Player, newPosition: Position): void {
        if (!player) return;

        this.markPositionAsDirty(player.position);

        if (this.useMockData) {
            const path = this.generatePathToPosition(player.position, newPosition);
            this.animatePlayerMovement(player, path);
            return;
        }
    }

    endTurn(): void {
        if (this.useMockData) {
            this.mockRotateCurrentPlayer();
            return;
        }
    }

    abandonGame(): void {
        if (this.useMockData) {
            this.initializeMockData();
            return;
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
        this.dirtyPositions.update((currentPositions) => {
            const newPositions = new Set(currentPositions);
            newPositions.add(position);
            return newPositions;
        });
    }

    private initializeMockData(): void {
        const mockPlayers: Player[] = [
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

        this.players.set(mockPlayers);
        this.currentPlayer.set(mockPlayers[0]);

        const initialPositions = new Set<Position>();
        for (const player of mockPlayers) {
            initialPositions.add(player.position);
        }
        this.dirtyPositions.set(initialPositions);
    }

    private mockRotateCurrentPlayer(): void {
        const currentPlayers = this.players();
        const current = this.currentPlayer();

        if (!current || currentPlayers.length === 0) return;

        const currentIndex = currentPlayers.findIndex((p) => p.id === current.id);
        const nextIndex = (currentIndex + 1) % currentPlayers.length;

        this.currentPlayer.set(currentPlayers[nextIndex]);
    }

    private generatePathToPosition(start: Position, end: Position): Position[] {
        const path: Position[] = [];
        const currentPos = { ...start };

        path.push({ ...currentPos });

        while (currentPos.col !== end.col) {
            if (currentPos.col < end.col) {
                currentPos.col++;
            } else {
                currentPos.col--;
            }
            path.push({ ...currentPos });
        }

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
        this.playerGateway.players$.pipe(takeUntil(this.destroy$)).subscribe((playerDtos: PlayerDto[]) => {
            this.players.set(playerDtos.map(PlayerMapper.toPlayer));
        });

        this.playerGateway.currentPlayer$.pipe(takeUntil(this.destroy$)).subscribe((playerDto) => {
            this.currentPlayer.set(playerDto ? PlayerMapper.toPlayer(playerDto) : undefined);
        });
    }

    private animatePlayerMovement(player: Player, path: Position[]): void {
        if (path.length === 0) return;

        let currentPathIndex = 0;
        let timeoutId: ReturnType<typeof setTimeout>;

        const cleanupSubscription = this.destroy$.subscribe(() => {
            if (timeoutId) {
                clearTimeout(timeoutId);
            }
        });

        const moveToNextPosition = () => {
            if (currentPathIndex >= path.length) {
                cleanupSubscription.unsubscribe();
                return;
            }

            const nextPosition = path[currentPathIndex];
            this.markPositionAsDirty(player.position);
            player.position = nextPosition;
            this.markPositionAsDirty(nextPosition);
            this.players.update((currentPlayers) => [...currentPlayers]);

            currentPathIndex++;
            timeoutId = setTimeout(moveToNextPosition, this.movementInterval);
        };

        moveToNextPosition();
    }
}
