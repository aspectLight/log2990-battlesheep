import { DestroyRef, inject, Injectable, Injector } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { PlayerMovementState } from '@app/enums/game.enum';
import { Position } from '@app/interfaces/game.interface';
import { DebugModeStateService } from '@app/services/debug-mode-state/debug-mode-state.service';
import { GameCanvasControllerService } from '@app/services/game-canvas-controller/game-canvas-controller.service';
import { GameInitializationSocketService } from '@app/services/game-initialization-socket/game-initialization-socket.service';
import { GameStateSocketService } from '@app/services/game-state-socket/game-state-socket.service';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { HighlightRendererService } from '@app/services/highlight-renderer/highlight-renderer.service';
import { HoverPathService } from '@app/services/hover-path/hover-path.service';
import { PlayerSocketService } from '@app/services/player-socket.service/player-socket.service';
import { CurrentPlayerChangedEventDto, GameInitializationResponseDto } from '@common/dtos/game-event.dto';
import { MovementCompletionDto } from '@common/dtos/player-event.dto';

const CLEAR_DELAY = 100;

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
    private readonly hoverPathService = inject(HoverPathService);
    private readonly injector = inject(Injector);

    private latestPositions: Position[] = [];
    private isDebugModeEnabled = false;
    private previousTurnState = false;

    initialize(): void {
        this.hoverPathService.initialize();

        this.setupTurnChangeListener();
        this.setupMovementStateListener();
        this.setupCurrentPlayerChangedListener();
        this.setupMovementCompletionListener();
        this.setupGameInitializationListener();
        this.setupDebugModeListener();

        this.canvasController.validatePosition = this.isValidPosition.bind(this);

        this.clearAllRendering();

        this.previousTurnState = this.gameState.isMyTurn();
        if (!this.previousTurnState) {
            this.clearAllRendering();
        }
    }

    refreshHighlights(): void {
        if (
            this.latestPositions.length > 0 &&
            this.gameState.isMyTurn() &&
            this.canvasController.movementState() !== PlayerMovementState.Moving &&
            !this.isDebugModeEnabled
        ) {
            this.highlightRenderer.update(this.latestPositions);
        }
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
                    this.clearAllRendering();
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
                const turnChanged = this.previousTurnState !== isMyTurn;
                this.previousTurnState = isMyTurn;

                this.clearAllRendering();

                if (!isMyTurn) {
                    this.latestPositions = [];

                    if (turnChanged) {
                        this.hoverPathService.forceClearTurnEnd();

                        setTimeout(() => {
                            this.clearAllRendering();
                            this.hoverPathService.forceClearTurnEnd();
                        }, CLEAR_DELAY);
                    }
                } else if (turnChanged && this.latestPositions.length > 0) {
                    setTimeout(() => {
                        this.refreshHighlights();
                    }, CLEAR_DELAY);
                }
            });
    }

    private setupMovementStateListener(): void {
        toObservable(this.canvasController.movementState, { injector: this.injector })
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((movementState) => {
                if (movementState === PlayerMovementState.Moving) {
                    this.clearAllRendering();
                }
            });
    }

    private setupCurrentPlayerChangedListener(): void {
        this.gameStateSocket
            .onCurrentPlayerChanged()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((event: CurrentPlayerChangedEventDto) => {
                this.hoverPathService.clearAllPaths();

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
                this.hoverPathService.clearAllPaths();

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

                    this.clearAllRendering();

                    if (myId && myId === currentTurnPlayerId && this.canvasController.movementState() !== PlayerMovementState.Moving) {
                        this.processAndDisplayMoves(response.liveSession.state.possiblePositions);
                    } else {
                        this.hoverPathService.forceClearTurnEnd();
                    }
                }
            });
    }

    private clearHighlights(): void {
        this.highlightRenderer.clear();
    }

    private clearAllRendering(): void {
        this.clearHighlights();
        this.hoverPathService.clearAllPaths();
    }

    private processAndDisplayMoves(possiblePositions: { row: number; col: number }[]): void {
        if (possiblePositions && possiblePositions.length > 0) {
            const positions: Position[] = possiblePositions.map((coord) => ({
                row: coord.row,
                col: coord.col,
            }));

            this.latestPositions = positions;

            this.hoverPathService.updateValidPositions(positions);

            if (!this.isDebugModeEnabled) {
                this.highlightRenderer.update(positions);
            }
        } else {
            this.clearAllRendering();
        }
    }
}
