import { Injectable, OnDestroy, computed, effect, inject, signal } from '@angular/core';
import { BoardStateService } from '@app/services/board-engine/board-state.service';
import { GameCanvasRendererService } from '@app/services/rendering/game-canvas-renderer.service';
import { BoardState } from '@app/shared/interfaces/board/board.interface';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { Subject, takeUntil } from 'rxjs';
import { GamePlayerService, Player } from './game-player.service';

export interface GameState {
    players: Player[];
    currentPlayerId: string | undefined;
    board: BoardState | undefined;
}

export enum PlayerState {
    IDLE = 'idle',
    MOVING = 'moving',
}

@Injectable({
    providedIn: 'root',
})
export class GameService implements OnDestroy {
    readonly gameState = signal<GameState>({
        players: [],
        currentPlayerId: undefined,
        board: undefined,
    });
    readonly players = signal<Player[]>([]);
    readonly currentPlayer = signal<Player | undefined>(undefined);
    readonly board = signal<BoardState | undefined>(undefined);
    readonly currentMovementPath = signal<Position[]>([]);
    readonly playerState = signal<PlayerState>(PlayerState.IDLE);
    readonly isLocked = computed(() => this.playerState() === PlayerState.MOVING);

    private readonly gamePlayerService = inject(GamePlayerService);
    private readonly boardStateService = inject(BoardStateService);
    private readonly canvasRenderer = inject(GameCanvasRendererService);
    private readonly destroy$ = new Subject<void>();

    private readonly playerPositions = new Map<string, Position>();

    constructor() {
        this.initializeListeners();
        this.setupBoardEffects();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    getAllPlayerPositions(): Player[] {
        const players = this.players();
        const currentPlayerId = this.gameState().currentPlayerId;

        return players.map((player) => ({
            ...player,
            isCurrentPlayer: player.id === currentPlayerId,
        }));
    }

    updatePlayerPosition(newPosition: Position): void {
        const currentPlayer = this.currentPlayer();
        if (!currentPlayer) return;

        this.gamePlayerService.updatePosition(currentPlayer, newPosition);
    }

    endTurn(): void {
        this.gamePlayerService.endTurn();
    }

    abandonGame(): void {
        this.gamePlayerService.abandonGame();
    }

    private setupBoardEffects(): void {
        effect(() => {
            const boardState = this.board();
            if (boardState) {
                this.ensureBoardRendered();
            }
        });
    }

    private async ensureBoardRendered(): Promise<void> {
        await this.boardStateService.markAllPositionsDirty();
    }

    private initializeListeners(): void {
        effect(() => {
            const boardState = this.boardStateService.state();
            if (boardState) {
                this.board.set(boardState);
                this.updateGameState({ board: boardState });
            }
        });

        this.gamePlayerService
            .getPlayers()
            .pipe(takeUntil(this.destroy$))
            .subscribe((players) => {
                this.players.set(players);
                this.updateGameState({ players });
                this.trackPlayerPositionChanges(players);
            });

        this.gamePlayerService
            .getCurrentPlayerId()
            .pipe(takeUntil(this.destroy$))
            .subscribe((currentPlayerId) => {
                this.updateGameState({ currentPlayerId });

                const players = this.players();
                const currentPlayer = players.find((player) => player.id === currentPlayerId);
                this.currentPlayer.set(currentPlayer);
            });
    }

    private updateGameState(partialState: Partial<GameState>): void {
        this.gameState.update((state) => ({
            ...state,
            ...partialState,
        }));
    }

    private trackPlayerPositionChanges(players: Player[]): void {
        const dirtyPositions: Position[] = [];

        players.forEach((player) => {
            const oldPosition = this.playerPositions.get(player.id);
            if (!oldPosition || oldPosition.row !== player.position.row || oldPosition.col !== player.position.col) {
                if (oldPosition) {
                    dirtyPositions.push(oldPosition);
                }
                dirtyPositions.push(player.position);

                this.playerPositions.set(player.id, { ...player.position });
            }
        });

        if (dirtyPositions.length > 0) {
            dirtyPositions.forEach((position) => {
                this.boardStateService.markTileDirty(position);
            });
        }
    }
}
