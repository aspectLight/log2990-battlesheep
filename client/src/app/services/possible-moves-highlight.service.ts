import { DestroyRef, inject, Injectable, Injector } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { Position } from '@app/interfaces/game.interface';
import { GameCanvasControllerService, PlayerMovementState } from '@app/services/game-canvas-controller.service';
import { GameStateService } from '@app/services/game-info.service';
import { HighlightRendererService } from '@app/services/rendering/element-renderers/highlight-renderer.service';
import { PlayerSocketService } from '@app/services/websockets/player-socket.service';
import { PlayerPossibleMovesDto } from '@common/dto/live-session/events/player.event.dto';

/**
 * Service that handles possible move highlighting based on player state
 * Coordinates between game state, player movement, and renderer to
 * show possible moves when appropriate
 */
@Injectable({
    providedIn: 'root',
})
export class PossibleMovesHighlightService {
    private readonly destroyRef = inject(DestroyRef);
    private readonly gameState = inject(GameStateService);
    private readonly canvasController = inject(GameCanvasControllerService);
    private readonly playerSocket = inject(PlayerSocketService);
    private readonly highlightRenderer = inject(HighlightRendererService);
    private readonly injector = inject(Injector);
    private lastMoveData: PlayerPossibleMovesDto | null = null;

    /**
     * Initializes the highlight service
     * Must be called after canvas initialization
     */
    initialize(): void {
        this.setupTurnChangeListener();
        this.setupMovementStateListener();
        this.setupPossibleMovesListener();
    }

    /**
     * Sets up listener for turn changes
     */
    private setupTurnChangeListener(): void {
        toObservable(this.gameState.isMyTurn, { injector: this.injector })
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((isMyTurn) => {
                if (!isMyTurn) {
                    this.clearHighlights();
                } else {
                    this.updateDisplayForActivePlayer();
                }
            });
    }

    /**
     * Sets up listener for movement state changes
     */
    private setupMovementStateListener(): void {
        toObservable(this.canvasController.movementState, { injector: this.injector })
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((movementState) => {
                if (movementState === PlayerMovementState.Moving) {
                    this.clearHighlights();
                } else if (this.gameState.isMyTurn()) {
                    this.updateDisplayForActivePlayer();
                }
            });
    }

    /**
     * Updates display for active player when idle
     */
    private updateDisplayForActivePlayer(): void {
        if (this.lastMoveData && this.canvasController.movementState() === PlayerMovementState.Idle) {
            this.processAndDisplayMoves(this.lastMoveData.possiblePositions);
        }
    }

    /**
     * Clears all highlights
     */
    private clearHighlights(): void {
        this.highlightRenderer.clear();
    }

    /**
     * Sets up listener for possible moves updates
     */
    private setupPossibleMovesListener(): void {
        this.playerSocket
            .onPossibleMovesUpdated()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((moveData) => {
                this.lastMoveData = moveData;

                if (this.gameState.isMyTurn() && this.canvasController.movementState() === PlayerMovementState.Idle) {
                    this.processAndDisplayMoves(moveData.possiblePositions);
                }
            });
    }

    /**
     * Processes and displays the given positions as highlights
     */
    private processAndDisplayMoves(possiblePositions: { row: number; col: number }[]): void {
        if (possiblePositions.length > 0) {
            const positions: Position[] = possiblePositions.map((coord) => ({
                row: coord.row,
                col: coord.col,
            }));
            this.highlightRenderer.update(positions);
        }
    }
}
