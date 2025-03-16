import { DestroyRef, inject, Injectable, Injector } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { Position } from '@app/interfaces/game.interface';
import { DebugModeStateService } from '@app/services/debug-mode-state.service';
import { GameCanvasControllerService, PlayerMovementState } from '@app/services/game-canvas-controller.service';
import { GameStateService } from '@app/services/game-state.service';
import { HighlightRendererService } from '@app/services/rendering/element-renderers/highlight-renderer.service';
import { GameInitializationSocketService } from '@app/services/websockets/game-initialization-socket.service';
import { GameStateSocketService } from '@app/services/websockets/game-state-socket.service';
import { PlayerSocketService } from '@app/services/websockets/player-socket.service';
import { CurrentPlayerChangedEventDto, GameInitializationResponseDto } from '@common/dto/game-event.dto';
import { MovementCompletionDto } from '@common/dto/player-event.dto';

@Injectable({
    providedIn: 'root',
})
export class PossibleMovesHighlightService {
    private readonly destroyRef = inject(DestroyRef);
    private readonly gameState = inject(GameStateService);
    private readonly canvasController = inject(GameCanvasControllerService);
    private readonly playerSocket = inject(PlayerSocketService);
    private readonly gameStateSocket = inject(GameStateSocketService);
    private readonly highlightRenderer = inject(HighlightRendererService);
    private readonly gameInitSocket = inject(GameInitializationSocketService);
    private readonly debugModeService = inject(DebugModeStateService);
    private readonly injector = inject(Injector);

    private latestPositions: Position[] = [];
    private isDebugModeEnabled = false;

    initialize(): void {
        this.setupTurnChangeListener();
        this.setupMovementStateListener();
        this.setupCurrentPlayerChangedListener();
        this.setupMovementCompletionListener();
        this.setupGameInitializationListener();
        this.setupDebugModeListener();

        this.canvasController.validatePosition = this.isValidPosition.bind(this);
    }

    isValidPosition(position: Position): boolean {
        return this.latestPositions.some((validPos) => validPos.row === position.row && validPos.col === position.col);
    }

    private setupDebugModeListener(): void {
        toObservable(this.debugModeService.isDebugModeEnabled, { injector: this.injector })
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((isEnabled) => {
                this.isDebugModeEnabled = isEnabled;

                if (isEnabled) {
                    this.clearHighlights();
                } else if (
                    this.latestPositions.length > 0 &&
                    this.gameState.isMyTurn() &&
                    this.canvasController.movementState() !== PlayerMovementState.Moving
                ) {
                    this.highlightRenderer.update(this.latestPositions);
                }
            });
    }

    private setupTurnChangeListener(): void {
        toObservable(this.gameState.isMyTurn, { injector: this.injector })
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((isMyTurn) => {
                if (!isMyTurn) {
                    this.clearHighlights();
                    this.latestPositions = [];
                }
            });
    }

    private setupMovementStateListener(): void {
        toObservable(this.canvasController.movementState, { injector: this.injector })
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((movementState) => {
                if (movementState === PlayerMovementState.Moving) {
                    this.clearHighlights();
                }
            });
    }

    private setupCurrentPlayerChangedListener(): void {
        this.gameStateSocket
            .onCurrentPlayerChanged()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((event: CurrentPlayerChangedEventDto) => {
                if (this.canvasController.movementState() !== PlayerMovementState.Moving) {
                    this.processAndDisplayMoves(event.possiblePositions);
                }
            });
    }

    private setupMovementCompletionListener(): void {
        this.playerSocket
            .onMovementComplete()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((event: MovementCompletionDto) => {
                if (this.canvasController.movementState() !== PlayerMovementState.Moving) {
                    this.processAndDisplayMoves(event.possiblePositions);
                }
            });
    }

    private setupGameInitializationListener(): void {
        this.gameInitSocket
            .onGameInitialized()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((response: GameInitializationResponseDto) => {
                if (response.success && response.liveSession?.state) {
                    const myId = this.gameState.myPlayerId();
                    const currentTurnPlayerId = response.liveSession.state.currentTurnPlayerId;
                    if (myId && myId === currentTurnPlayerId && this.canvasController.movementState() !== PlayerMovementState.Moving) {
                        this.processAndDisplayMoves(response.liveSession.state.possiblePositions);
                    }
                }
            });
    }

    private clearHighlights(): void {
        this.highlightRenderer.clear();
    }

    private processAndDisplayMoves(possiblePositions: { row: number; col: number }[]): void {
        if (possiblePositions && possiblePositions.length > 0) {
            const positions: Position[] = possiblePositions.map((coord) => ({
                row: coord.row,
                col: coord.col,
            }));

            this.latestPositions = positions;

            if (!this.isDebugModeEnabled) {
                this.highlightRenderer.update(positions);
            }
        }
    }
}
