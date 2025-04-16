import { inject, Injectable, OnDestroy } from '@angular/core';
import { HIDDEN_STYLE_VALUE } from '@app/constants/canvas-core.constants';
import {
    EDGE_HIGHLIGHT_BASE_BLUR,
    EDGE_HIGHLIGHT_COLOR,
    EDGE_HIGHLIGHT_PULSE_AMPLITUDE,
    EDGE_HIGHLIGHT_PULSE_FREQUENCY,
    EDGE_HIGHLIGHT_WIDTH,
} from '@app/constants/canvas-renderers.constants';
import { GridCoordinate } from '@app/interfaces/core/coordinate.interface';
import { CanvasCellDimensions } from '@app/interfaces/ui/canvas.interface';
import { BaseRenderer } from '@app/services/base-renderer/base-renderer.service';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { Observable, Subject, Subscription } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';

@Injectable({
    providedIn: 'root',
})
export class EdgeHighlightRendererService implements OnDestroy {
    private highlightedPosition: GridCoordinate | null = null;
    private readonly cancelOperation$ = new Subject<void>();
    private operationSubscription?: Subscription;
    private readonly boardService = inject(BoardStateService);
    private readonly baseRenderer: BaseRenderer;

    constructor() {
        this.baseRenderer = new BaseRenderer(this.boardService);
    }

    initializeCanvas(canvas: HTMLCanvasElement, zIndex: number = 2, pointerEvents: string = HIDDEN_STYLE_VALUE): void {
        this.baseRenderer.initializeCanvas(canvas, zIndex, pointerEvents);
    }

    ngOnDestroy(): void {
        this.operationSubscription?.unsubscribe();
        this.cancelOperation$.next();
        this.cancelOperation$.complete();
        this.baseRenderer.destroy();
    }

    async highlightPosition(position: GridCoordinate | null): Promise<void> {
        if (!position) return this.clear();
        if (!this.validateInitialConditions()) return;

        this.cancelOperation$.next();

        try {
            this.baseRenderer.clearCanvas();
            if (!this.validateAndSetPosition(position)) return;
            return this.startHighlightAnimation();
        } catch {
            return Promise.resolve();
        }
    }

    clear(): void {
        this.highlightedPosition = null;
        this.baseRenderer.clearCanvas();
    }

    private validateInitialConditions(): boolean {
        if (!this.boardService.isInitialized()) return false;

        try {
            this.baseRenderer.validateInitialization();
            return true;
        } catch {
            return false;
        }
    }

    private validateAndSetPosition(position: GridCoordinate | null): boolean {
        if (!position) {
            this.highlightedPosition = null;
            return false;
        }

        try {
            this.baseRenderer.validatePosition(position);
            this.highlightedPosition = position;
            return true;
        } catch {
            this.highlightedPosition = null;
            return false;
        }
    }

    private async startHighlightAnimation(): Promise<void> {
        return new Promise<void>((resolve, reject) => {
            this.operationSubscription?.unsubscribe();

            this.operationSubscription = this.createUpdateObservable()
                .pipe(
                    takeUntil(this.cancelOperation$),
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
                if (this.highlightedPosition) this.drawEdgeHighlight(this.highlightedPosition);
                observer.next();
                observer.complete();
            } catch (error) {
                observer.error(error);
            }
        });
    }

    private drawEdgeHighlight(gridPosition: GridCoordinate): void {
        const ctx = this.getValidContext();
        if (!ctx) return;

        try {
            const canvasDimensions = this.calculateHighlightDimensions(gridPosition);
            this.drawInitialHighlight(ctx, canvasDimensions);
            this.startHighlightPulseAnimation(gridPosition, canvasDimensions);
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : JSON.stringify(error, null, 2);
            throw new Error(`Failed to draw edge highlight: ${message}`);
        }
    }

    private getValidContext(): CanvasRenderingContext2D | null {
        return this.baseRenderer.getContext();
    }

    private calculateHighlightDimensions(gridPosition: GridCoordinate): CanvasCellDimensions {
        const cellSize = this.baseRenderer.cellSize;
        const x = gridPosition.col * cellSize;
        const y = gridPosition.row * cellSize;
        return { x, y, cellSize };
    }

    private drawInitialHighlight(ctx: CanvasRenderingContext2D, dimensions: CanvasCellDimensions): void {
        ctx.strokeStyle = EDGE_HIGHLIGHT_COLOR;
        ctx.lineWidth = EDGE_HIGHLIGHT_WIDTH;

        ctx.beginPath();
        ctx.rect(dimensions.x, dimensions.y, dimensions.cellSize, dimensions.cellSize);
        ctx.stroke();
    }

    private startHighlightPulseAnimation(gridPosition: GridCoordinate, canvasDimensions: CanvasCellDimensions): void {
        const animationLoop = () => {
            if (this.highlightedPosition?.row !== gridPosition.row || this.highlightedPosition?.col !== gridPosition.col) {
                return;
            }

            this.baseRenderer.clearCanvas();

            const ctx = this.getValidContext();
            if (!ctx) return;

            this.drawPulsingHighlight(ctx, canvasDimensions);

            requestAnimationFrame(animationLoop);
        };

        requestAnimationFrame(animationLoop);
    }

    private drawPulsingHighlight(ctx: CanvasRenderingContext2D, dimensions: CanvasCellDimensions): void {
        const currentBlur = EDGE_HIGHLIGHT_BASE_BLUR + Math.sin(Date.now() / EDGE_HIGHLIGHT_PULSE_FREQUENCY) * EDGE_HIGHLIGHT_PULSE_AMPLITUDE;

        ctx.shadowColor = EDGE_HIGHLIGHT_COLOR;
        ctx.shadowBlur = currentBlur;
        ctx.strokeStyle = EDGE_HIGHLIGHT_COLOR;
        ctx.lineWidth = EDGE_HIGHLIGHT_WIDTH;

        ctx.beginPath();
        ctx.rect(dimensions.x, dimensions.y, dimensions.cellSize, dimensions.cellSize);
        ctx.stroke();

        ctx.shadowBlur = 0;
    }
}
