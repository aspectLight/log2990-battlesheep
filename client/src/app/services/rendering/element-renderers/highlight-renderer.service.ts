import { Injectable, NgZone, OnDestroy } from '@angular/core';
import { BoardStateService } from '@app/services/board-engine/board-state.service';
import { BaseRendererService } from '@app/services/rendering/element-renderers/base-renderer.service';
import { DEFAULT_HIGHLIGHT_RENDER_OPTIONS, HIGHLIGHT_COLOR, HighlightRenderOptions } from '@app/shared/constants/canvas-constants';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { BehaviorSubject, Observable, Subject, Subscription, merge } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';

@Injectable({
    providedIn: 'root',
})
export class HighlightRendererService extends BaseRendererService implements OnDestroy {
    private readonly highlightedPositions: Set<Position> = new Set();
    private readonly highlightState$ = new BehaviorSubject<Set<Position>>(new Set());
    private readonly cancelOperation$ = new Subject<void>();
    private operationSubscription?: Subscription;

    constructor(
        protected readonly boardService: BoardStateService,
        private readonly ngZone: NgZone,
    ) {
        super(boardService);
    }

    override ngOnDestroy(): void {
        this.cancelOperation$.next();
        this.cancelOperation$.complete();
        this.highlightState$.complete();

        if (this.operationSubscription) {
            this.operationSubscription.unsubscribe();
        }

        super.ngOnDestroy();
    }

    setHighlightedPositions(positions: Position[]): void {
        this.cancelOperation$.next();

        this.highlightedPositions.clear();
        positions.forEach((position) => this.highlightedPositions.add(position));

        this.highlightState$.next(new Set(this.highlightedPositions));
        this.redrawHighlights();
    }

    addHighlightedPosition(position: Position, options: HighlightRenderOptions = DEFAULT_HIGHLIGHT_RENDER_OPTIONS): void {
        try {
            this.validatePosition(position);
            this.highlightedPositions.add(position);
            this.highlightState$.next(new Set(this.highlightedPositions));
            this.drawHighlight(position, options);
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : String(error);
            throw new Error(`Failed to add highlighted position: ${message}`);
        }
    }

    clearAllHighlights(): void {
        this.cancelOperation$.next();
        this.highlightedPositions.clear();
        this.highlightState$.next(new Set());
        this.clearCanvas();
    }

    async update(dirtyRegions: Set<Position>): Promise<void> {
        this.validateInitialization();

        if (!dirtyRegions.size) return;

        this.cancelOperation$.next();

        try {
            const regionsToProcess = Array.from(dirtyRegions).filter((position) => this.highlightedPositions.has(position));

            if (regionsToProcess.length === 0) return;

            return new Promise<void>((resolve, reject) => {
                if (this.operationSubscription) {
                    this.operationSubscription.unsubscribe();
                }

                this.ngZone.runOutsideAngular(() => {
                    this.operationSubscription = this.createUpdateObservable(regionsToProcess)
                        .pipe(
                            takeUntil(merge(this.cancelOperation$, this.destroy$)),
                            finalize(() => resolve()),
                        )
                        .subscribe({
                            error: (err) => {
                                const wrappedError = err instanceof Error ? err : new Error(String(err));
                                reject(wrappedError);
                            },
                        });
                });
            });
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : String(error);
            throw new Error(`Highlight update failed: ${message}`);
        }
    }

    private createUpdateObservable(positions: Position[]): Observable<void> {
        return new Observable<void>((observer) => {
            try {
                positions.forEach((position) => {
                    this.drawHighlight(position);
                });
                observer.next();
                observer.complete();
            } catch (error) {
                observer.error(error);
            }
        });
    }

    private redrawHighlights(): void {
        this.clearCanvas();
        this.highlightedPositions.forEach((position) => {
            this.drawHighlight(position);
        });
    }

    private drawHighlight(position: Position, options: HighlightRenderOptions = DEFAULT_HIGHLIGHT_RENDER_OPTIONS): void {
        this.validateInitialization();
        if (!this.canvasContext) return;

        try {
            this.validatePosition(position);

            if (options.clearBeforeDraw) {
                this.clearCanvas();
            }

            const x = position.col * this.cellSize;
            const y = position.row * this.cellSize;

            this.canvasContext.fillStyle = HIGHLIGHT_COLOR;
            this.canvasContext.fillRect(x, y, this.cellSize, this.cellSize);
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : String(error);
            throw new Error(`Failed to draw highlight: ${message}`);
        }
    }
}
