import { computed, effect, inject, Injectable, signal, Signal, WritableSignal } from '@angular/core';
import { BoardStateService } from '@app/services/core/board-engine/board-state.service';
import { GamePlayerService } from '@app/services/game/session/game-player.service';
import { BoardState } from '@app/shared/interfaces/board/board.interface';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { GameState, Player, PlayerState } from '@app/shared/interfaces/sprint2';

@Injectable({
    providedIn: 'root',
})
export class GameService {
    readonly gameState: WritableSignal<GameState>;
    readonly players: Signal<Player[]>;
    readonly currentPlayer: Signal<Player | undefined>;
    readonly board: WritableSignal<BoardState | undefined>;
    readonly currentMovementPath: WritableSignal<Position[]>;
    readonly playerState: WritableSignal<PlayerState>;
    readonly isLocked: Signal<boolean>;

    private readonly gamePlayerService = inject(GamePlayerService);
    private readonly boardStateService = inject(BoardStateService);
    private readonly playerPositions: Map<string, Position>;

    constructor() {
        this.gameState = signal<GameState>({
            players: [],
            currentPlayerId: undefined,
            board: undefined,
        });

        this.players = computed(() => this.gamePlayerService.getPlayers());
        this.currentPlayer = computed(() => this.gamePlayerService.getCurrentPlayer());
        this.board = signal<BoardState | undefined>(undefined);
        this.currentMovementPath = signal<Position[]>([]);
        this.playerState = signal<PlayerState>(PlayerState.IDLE);
        this.isLocked = computed(() => this.playerState() === PlayerState.MOVING);
        this.playerPositions = new Map<string, Position>();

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
            const players = this.gamePlayerService.getPlayers();
            this.updateGameState({ players });
            this.trackPlayerPositionChanges(players);
        });

        effect(() => {
            const currentPlayer = this.gamePlayerService.getCurrentPlayer();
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
                // this.boardStateService.markPositionDirty(position);
            });
        }
    }
}
