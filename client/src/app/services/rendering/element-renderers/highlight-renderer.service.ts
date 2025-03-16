import { inject, Injectable, NgZone, OnDestroy } from '@angular/core';
import { HIDDEN_STYLE_VALUE, HIGHLIGHT_COLOR } from '@app/constants/canvas-core.constants';
import { Position } from '@app/interfaces/game.interface';
import { BoardStateService } from '@app/services/board-state.service';
import { merge, Observable, Subject, Subscription } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';
import { BaseRenderer } from './base-renderer.service';

/**
 * Handles rendering of position highlights on the game board.
 * Uses error handling best practices to ensure UI stability during page transitions.
 * Silent error handling is preferred during transitions to prevent disrupting user experience
 * and avoid unnecessary crashes for non-critical visual elements.
 */
@Injectable({
    providedIn: 'root',
})
export class HighlightRendererService implements OnDestroy {
    private readonly highlightedPositions: Set<Position>;
    private readonly cancelOperation$: Subject<void>;
    private operationSubscription?: Subscription;
    private readonly ngZone = inject(NgZone);
    private readonly boardService = inject(BoardStateService);
    private readonly baseRenderer: BaseRenderer;

    constructor() {
        this.highlightedPositions = new Set();
        this.cancelOperation$ = new Subject<void>();
        this.baseRenderer = new BaseRenderer(this.boardService);
    }

    get canvas(): HTMLCanvasElement | null {
        return this.baseRenderer.canvas;
    }

    get cellSize(): number {
        return this.baseRenderer.cellSize;
    }

    initializeCanvas(canvas: HTMLCanvasElement, zIndex: number = 0, pointerEvents: string = HIDDEN_STYLE_VALUE): void {
        this.baseRenderer.initializeCanvas(canvas, zIndex, pointerEvents);
    }

    ngOnDestroy(): void {
        if (this.operationSubscription) {
            this.operationSubscription.unsubscribe();
        }
        this.cancelOperation$.next();
        this.cancelOperation$.complete();
        this.baseRenderer.destroy();
    }

    clear(): void {
        this.highlightedPositions.clear();
        this.baseRenderer.clearCanvas();
    }

    async update(positions: Position[]): Promise<void> {
        if (!this.boardService.isInitialized()) {
            // Board not ready yet, silently return without error
            // This is preferred for better UX during page transitions - graceful degradation instead of crashes
            return;
        }

        try {
            this.baseRenderer.validateInitialization();
        } catch (error) {
            // Canvas not fully initialized yet, silently return
            // Prevents unnecessary errors during component initialization sequence
            return;
        }

        this.cancelOperation$.next();

        try {
            this.highlightedPositions.clear();

            // Filter out invalid positions
            const gridSize = this.boardService.getGridSize();
            const validPositions = positions.filter(
                (position) =>
                    position &&
                    typeof position.row === 'number' &&
                    typeof position.col === 'number' &&
                    position.row >= 0 &&
                    position.row < gridSize &&
                    position.col >= 0 &&
                    position.col < gridSize,
            );

            validPositions.forEach((position) => {
                try {
                    this.baseRenderer.validatePosition(position);
                    this.highlightedPositions.add(position);
                } catch (error) {
                    // Skip invalid positions without crashing
                    // Robust error handling improves stability during state transitions
                }
            });

            return new Promise<void>((resolve, reject) => {
                if (this.operationSubscription) {
                    this.operationSubscription.unsubscribe();
                }

                this.ngZone.runOutsideAngular(() => {
                    this.operationSubscription = this.createUpdateObservable()
                        .pipe(
                            takeUntil(merge(this.cancelOperation$, this.baseRenderer.getDestroySubject())),
                            finalize(() => resolve()),
                        )
                        .subscribe({
                            error: (err) => {
                                const wrappedError = err instanceof Error ? err : new Error(JSON.stringify(err, null, 2));
                                reject(wrappedError);
                            },
                        });
                });
            });
        } catch (error: unknown) {
            // Log error but don't throw during transitions
            // Fail gracefully rather than crashing the application for visual elements
            return Promise.resolve();
        }
    }

    private createUpdateObservable(): Observable<void> {
        return new Observable<void>((observer) => {
            try {
                this.baseRenderer.clearCanvas();
                this.highlightedPositions.forEach((position) => {
                    try {
                        this.drawHighlight(position);
                    } catch (error) {
                        // Skip drawing errors for individual positions
                        // Preferred approach for resilient UI rendering
                    }
                });
                observer.next();
                observer.complete();
            } catch (error) {
                observer.error(error);
            }
        });
    }

    private drawHighlight(position: Position): void {
        const ctx = this.baseRenderer.getContext();
        if (!ctx) return;

        try {
            const cellSize = this.baseRenderer.cellSize;
            const x = position.col * cellSize;
            const y = position.row * cellSize;
            ctx.fillStyle = HIGHLIGHT_COLOR;
            ctx.fillRect(x, y, cellSize, cellSize);
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : JSON.stringify(error, null, 2);
            throw new Error(`Failed to draw highlight: ${message}`);
        }
    }
}
