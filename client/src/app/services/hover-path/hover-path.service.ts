import { DestroyRef, inject, Injectable, Injector } from '@angular/core';
import { takeUntilDestroyed, toObservable } from '@angular/core/rxjs-interop';
import { IMMEDIATE_TIMEOUT, SECONDARY_CLEAR_TIMEOUT } from '@app/constants/notification.constants';
import { PlayerMovementState } from '@app/enums/game.enum';
import { Position } from '@app/interfaces/game.interface';
import { DebugModeStateService } from '@app/services/debug-mode-state/debug-mode-state.service';
import { GameCanvasControllerService } from '@app/services/game-canvas-controller/game-canvas-controller.service';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { PathCalculationService } from '@app/services/path-calculation/path-calculation.service';
import { PathRendererService } from '@app/services/path-renderer/path-renderer.service';
import { Subject } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class HoverPathService {
    private readonly destroyRef = inject(DestroyRef);
    private readonly gameState = inject(GameStateService);
    private readonly canvasController = inject(GameCanvasControllerService);
    private readonly playerService = inject(GamePlayerService);
    private readonly pathRenderer = inject(PathRendererService);
    private readonly pathCalculator = inject(PathCalculationService);
    private readonly debugModeService = inject(DebugModeStateService);
    private readonly injector = inject(Injector);

    private hoverPosition: Position | null = null;
    private validPositions: Position[] = [];
    private readonly hoverUpdate$ = new Subject<Position>();
    private isHoverPathEnabled = true;
    private isInitialized = false;
    private isMyTurn = false;

    initialize(): void {
        if (this.isInitialized) return;

        this.setupTurnChangeListener();
        this.setupMovementStateListener();
        this.setupDebugModeListener();
        this.setupHoverUpdateListener();

        this.forceClearPath();
        this.isInitialized = true;

        this.isMyTurn = this.gameState.isMyTurn();
        if (!this.isMyTurn) {
            this.forceClearPath();
        }
    }

    updateValidPositions(positions: Position[]): void {
        this.validPositions = positions;

        if (!this.isMyTurn) {
            this.forceClearPath();
            return;
        }

        if (this.canShowPath() && this.hoverPosition) {
            this.calculateAndRenderPath(this.hoverPosition);
        } else {
            this.forceClearPath();
        }
    }

    onHover(position: Position): void {
        if (!this.isMyTurn) {
            this.forceClearPath();
            return;
        }

        this.hoverPosition = position;

        if (this.canShowPath()) {
            this.hoverUpdate$.next(position);
        } else {
            this.forceClearPath();
        }
    }

    onHoverEnd(): void {
        this.hoverPosition = null;
        this.forceClearPath();
    }

    clearAllPaths(): void {
        this.forceClearPath();
        this.hoverPosition = null;
    }

    forceClearTurnEnd(): void {
        this.hoverPosition = null;
        this.isMyTurn = false;
        this.isHoverPathEnabled = false;
        this.forceClearPath();

        setTimeout(() => {
            this.forceClearPath();
        }, IMMEDIATE_TIMEOUT);

        setTimeout(() => {
            this.forceClearPath();
        }, SECONDARY_CLEAR_TIMEOUT);
    }

    private canShowPath(): boolean {
        return this.isHoverPathEnabled && this.isMyTurn && this.isPlayerInIdleState() && !this.debugModeService.isDebugModeEnabled();
    }

    private isPlayerInIdleState(): boolean {
        return this.canvasController.movementState() === PlayerMovementState.Idle;
    }

    private setupHoverUpdateListener(): void {
        this.hoverUpdate$.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((position) => {
            if (!this.isMyTurn) {
                this.forceClearPath();
                return;
            }

            if (this.canShowPath()) {
                this.calculateAndRenderPath(position);
            } else {
                this.forceClearPath();
            }
        });
    }

    private setupTurnChangeListener(): void {
        toObservable(this.gameState.isMyTurn, { injector: this.injector })
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((isMyTurn) => {
                const wasTurn = this.isMyTurn;

                this.isMyTurn = isMyTurn;

                this.forceClearPath();

                if (!isMyTurn) {
                    this.hoverPosition = null;
                    this.validPositions = [];
                    this.isHoverPathEnabled = false;

                    this.forceClearPath();
                    setTimeout(() => this.forceClearPath(), IMMEDIATE_TIMEOUT);
                } else {
                    this.isHoverPathEnabled = this.isPlayerInIdleState();

                    this.forceClearPath();
                }

                if (wasTurn && !isMyTurn) {
                    this.forceClearTurnEnd();
                }
            });
    }

    private setupMovementStateListener(): void {
        toObservable(this.canvasController.movementState, { injector: this.injector })
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((movementState) => {
                if (!this.isMyTurn) {
                    this.forceClearPath();
                    return;
                }

                this.isHoverPathEnabled = movementState === PlayerMovementState.Idle;

                if (movementState !== PlayerMovementState.Idle) {
                    this.forceClearPath();
                } else if (this.canShowPath() && this.hoverPosition) {
                    this.calculateAndRenderPath(this.hoverPosition);
                } else {
                    this.forceClearPath();
                }
            });
    }

    private setupDebugModeListener(): void {
        toObservable(this.debugModeService.isDebugModeEnabled, { injector: this.injector })
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((isEnabled) => {
                if (!this.isMyTurn) {
                    this.forceClearPath();
                    return;
                }

                if (isEnabled) {
                    this.forceClearPath();
                } else if (this.canShowPath() && this.hoverPosition) {
                    this.calculateAndRenderPath(this.hoverPosition);
                } else {
                    this.forceClearPath();
                }
            });
    }

    private calculateAndRenderPath(position: Position): void {
        if (!this.isMyTurn) {
            this.forceClearPath();
            return;
        }

        if (!this.canShowPath()) {
            this.forceClearPath();
            return;
        }

        if (this.validPositions.length === 0) {
            this.forceClearPath();
            return;
        }

        const myPlayerId = this.gameState.myPlayerId();
        if (!myPlayerId) {
            this.forceClearPath();
            return;
        }

        const myPlayer = this.playerService.getPlayers().find((p) => p.id === myPlayerId);
        if (!myPlayer) {
            this.forceClearPath();
            return;
        }

        const startPosition = myPlayer.position;
        const result = this.pathCalculator.findShortestPath(startPosition, position, this.validPositions);

        if (result.path.length > 0) {
            this.pathRenderer.update(result.path);
        } else {
            this.forceClearPath();
        }
    }

    private clearPath(): void {
        this.pathRenderer.update([]);
    }

    private forceClearPath(): void {
        this.clearPath();

        if (this.pathRenderer.canvas) {
            try {
                const context = this.pathRenderer.canvas.getContext('2d');
                if (context) {
                    context.clearRect(0, 0, this.pathRenderer.canvas.width, this.pathRenderer.canvas.height);
                }
            } catch (error) {
                this.clearPath();
            }
        }
    }
}
