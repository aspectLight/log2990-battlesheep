import { Injectable, computed, effect, inject, signal } from '@angular/core';
import { BoardStateService } from '@app/services/board-engine/board-state.service';
import { BoardState } from '@app/shared/interfaces/board/board.interface';
import { Position } from '@app/shared/interfaces/common/position.interface';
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
export class GameService {
    readonly gameState = signal<GameState>({
        players: [],
        currentPlayerId: undefined,
        board: undefined,
    });

    readonly players = computed(() => this.gamePlayerService.players());
    readonly currentPlayer = computed(() => this.gamePlayerService.currentPlayer());
    readonly board = signal<BoardState | undefined>(undefined);
    readonly currentMovementPath = signal<Position[]>([]);
    readonly playerState = signal<PlayerState>(PlayerState.IDLE);
    readonly isLocked = computed(() => this.playerState() === PlayerState.MOVING);

    private readonly gamePlayerService = inject(GamePlayerService);
    private readonly boardStateService = inject(BoardStateService);
    private readonly playerPositions = new Map<string, Position>();

    constructor() {
        this.setupEffects();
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
        console.log('updatePlayerPosition', newPosition);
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

    private setupEffects(): void {
        effect(() => {
            const boardState = this.boardStateService.state();
            if (boardState) {
                this.board.set(boardState);
                this.updateGameState({ board: boardState });
                void this.ensureBoardRendered();
            }
        });

        effect(() => {
            const players = this.gamePlayerService.players();
            this.updateGameState({ players });
            this.trackPlayerPositionChanges(players);
        });

        effect(() => {
            const currentPlayer = this.gamePlayerService.currentPlayer();
            this.updateGameState({ currentPlayerId: currentPlayer?.id });
        });
    }

    private async ensureBoardRendered(): Promise<void> {
        await this.boardStateService.markAllPositionsDirty();
    }

    private updateGameState(partialState: Partial<GameState>): void {
        this.gameState.update((state) => ({
            ...state,
            ...partialState,
        }));
    }

    private trackPlayerPositionChanges(players: Player[]): void {
        const dirtyPositions = new Set<Position>();

        players.forEach((player) => {
            const oldPosition = this.playerPositions.get(player.id);
            if (!oldPosition || oldPosition.row !== player.position.row || oldPosition.col !== player.position.col) {
                if (oldPosition) {
                    dirtyPositions.add(oldPosition);
                }
                dirtyPositions.add(player.position);

                this.playerPositions.set(player.id, { ...player.position });
            }
        });

        if (dirtyPositions.size > 0) {
            dirtyPositions.forEach((position) => {
                void this.boardStateService.markPositionDirty(position);
            });
        }
    }
}
