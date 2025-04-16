import { inject, Injectable, OnDestroy } from '@angular/core';
import { HIDDEN_STYLE_VALUE, HIGHLIGHT_COLOR } from '@app/constants/canvas-core.constants';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { BaseRenderer } from '@app/services/base-renderer/base-renderer.service';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { merge, Observable, Subject, Subscription } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';

@Injectable({
    providedIn: 'root',
})
export class HighlightRendererService implements OnDestroy {
    private readonly highlightedPositions: Set<Position>;
    private readonly cancelOperation$: Subject<void>;
    private operationSubscription?: Subscription;
    private readonly boardService = inject(BoardStateService);
    private readonly baseRenderer: BaseRenderer;

    constructor() {
        this.highlightedPositions = new Set();
        this.cancelOperation$ = new Subject<void>();
        this.baseRenderer = new BaseRenderer(this.boardService);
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
        if (!this.validateServiceState()) {
            return;
        }

        this.cancelOngoingOperation();

        try {
            this.processPositions(positions);
            return this.executeUpdate();
        } catch {
            return Promise.resolve();
        }
    }

    private validateServiceState(): boolean {
        if (!this.boardService.isInitialized()) {
            return false;
        }

        try {
            this.baseRenderer.validateInitialization();
            return true;
        } catch {
            return false;
        }
    }

    private cancelOngoingOperation(): void {
        this.cancelOperation$.next();
    }

    private processPositions(positions: Position[]): void {
        this.highlightedPositions.clear();

        positions.forEach((position) => {
            try {
                this.baseRenderer.validatePosition(position);
                this.highlightedPositions.add(position);
            } catch {
                // Skip invalid positions without crashing
                // During avatar transitions and game state updates, temporary rendering errors may occur
                // due to race conditions between state changes and canvas updates. These errors are expected
                // and non-critical since:
                // 1. The next render cycle will correct any visual inconsistencies
                // 2. Game logic and state remain unaffected
                // 3. Prevents error logging spam in the console
                // 4. Improves user experience by avoiding error popups for transient visual issues
                // Silently handling rendering errors during transitions
            }
        });

        this.baseRenderer.clearCanvas();
    }

    private async executeUpdate(): Promise<void> {
        return new Promise<void>((resolve, reject) => {
            if (this.operationSubscription) {
                this.operationSubscription.unsubscribe();
            }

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
    }

    private createUpdateObservable(): Observable<void> {
        return new Observable<void>((observer) => {
            try {
                this.baseRenderer.clearCanvas();
                this.highlightedPositions.forEach((position) => {
                    try {
                        this.drawHighlight(position);
                    } catch {
                        // During avatar transitions and game state updates, temporary rendering errors may occur
                        // due to race conditions between state changes and canvas updates. These errors are expected
                        // and non-critical since:
                        // 1. The next render cycle will correct any visual inconsistencies
                        // 2. Game logic and state remain unaffected
                        // 3. Prevents error logging spam in the console
                        // 4. Improves user experience by avoiding error popups for transient visual issues
                        // Silently handling rendering errors during transitions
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
