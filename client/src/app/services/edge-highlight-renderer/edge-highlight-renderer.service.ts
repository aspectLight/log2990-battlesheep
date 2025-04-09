import { inject, Injectable, OnDestroy } from '@angular/core';
import { HIDDEN_STYLE_VALUE } from '@app/constants/canvas-core.constants';
import {
    EDGE_HIGHLIGHT_BASE_BLUR,
    EDGE_HIGHLIGHT_COLOR,
    EDGE_HIGHLIGHT_PULSE_AMPLITUDE,
    EDGE_HIGHLIGHT_PULSE_FREQUENCY,
    EDGE_HIGHLIGHT_WIDTH,
} from '@app/constants/canvas-renderers.constants';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { BaseRenderer } from '@app/services/base-renderer/base-renderer.service';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { Observable, Subject, Subscription } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';

@Injectable({
    providedIn: 'root',
})
export class EdgeHighlightRendererService implements OnDestroy {
    private highlightedPosition: Position | null = null;
    private readonly cancelOperation$ = new Subject<void>();
    private operationSubscription?: Subscription;
    private readonly boardService = inject(BoardStateService);
    private readonly baseRenderer: BaseRenderer;

    constructor() {
        this.baseRenderer = new BaseRenderer(this.boardService);
    }

    get canvas(): HTMLCanvasElement | null {
        return this.baseRenderer.canvas;
    }

    get cellSize(): number {
        return this.baseRenderer.cellSize;
    }

    initializeCanvas(canvas: HTMLCanvasElement, zIndex: number = 2, pointerEvents: string = HIDDEN_STYLE_VALUE): void {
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

    async highlightPosition(position: Position | null): Promise<void> {
        if (!position) {
            this.clear();
            return;
        }

        if (!this.validateInitialConditions()) {
            return;
        }

        this.cancelOperation$.next();

        try {
            this.baseRenderer.clearCanvas();

            if (!this.validateAndSetPosition(position)) {
                return;
            }

            return this.startHighlightAnimation();
        } catch (error: unknown) {
            return Promise.resolve();
        }
    }

    clear(): void {
        this.highlightedPosition = null;
        this.baseRenderer.clearCanvas();
    }

    private validateInitialConditions(): boolean {
        if (!this.boardService.isInitialized()) {
            return false;
        }

        try {
            this.baseRenderer.validateInitialization();
            return true;
        } catch (error) {
            return false;
        }
    }

    private validateAndSetPosition(position: Position | null): boolean {
        if (!position) {
            this.highlightedPosition = null;
            return false;
        }

        try {
            this.baseRenderer.validatePosition(position);
            this.highlightedPosition = position;
            return true;
        } catch (error) {
            this.highlightedPosition = null;
            return false;
        }
    }

    private async startHighlightAnimation(): Promise<void> {
        return new Promise<void>((resolve, reject) => {
            if (this.operationSubscription) {
                this.operationSubscription.unsubscribe();
            }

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

                if (this.highlightedPosition) {
                    this.drawEdgeHighlight(this.highlightedPosition);
                }

                observer.next();
                observer.complete();
            } catch (error) {
                observer.error(error);
            }
        });
    }

    private drawEdgeHighlight(position: Position): void {
        const ctx = this.getValidContext();
        if (!ctx) return;

        try {
            const { x, y, cellSize } = this.calculateHighlightDimensions(position);
            this.drawInitialHighlight(ctx, x, y, cellSize);
            this.startHighlightPulseAnimation(position, x, y, cellSize);
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : JSON.stringify(error, null, 2);
            throw new Error(`Failed to draw edge highlight: ${message}`);
        }
    }

    private getValidContext(): CanvasRenderingContext2D | null {
        return this.baseRenderer.getContext();
    }

    private calculateHighlightDimensions(position: Position): { x: number; y: number; cellSize: number } {
        const cellSize = this.baseRenderer.cellSize;
        const x = position.col * cellSize;
        const y = position.row * cellSize;
        return { x, y, cellSize };
    }

    private drawInitialHighlight(ctx: CanvasRenderingContext2D, x: number, y: number, cellSize: number): void {
        ctx.strokeStyle = EDGE_HIGHLIGHT_COLOR;
        ctx.lineWidth = EDGE_HIGHLIGHT_WIDTH;

        ctx.beginPath();
        ctx.rect(x, y, cellSize, cellSize);
        ctx.stroke();
    }

    private startHighlightPulseAnimation(position: Position, x: number, y: number, cellSize: number): void {
        const animationLoop = () => {
            if (this.highlightedPosition?.row !== position.row || this.highlightedPosition?.col !== position.col) {
                return;
            }

            this.baseRenderer.clearCanvas();

            const ctx = this.getValidContext();
            if (!ctx) return;

            this.drawPulsingHighlight(ctx, x, y, cellSize);

            requestAnimationFrame(animationLoop);
        };

        requestAnimationFrame(animationLoop);
    }

    private drawPulsingHighlight(ctx: CanvasRenderingContext2D, x: number, y: number, cellSize: number): void {
        const currentBlur = EDGE_HIGHLIGHT_BASE_BLUR + Math.sin(Date.now() / EDGE_HIGHLIGHT_PULSE_FREQUENCY) * EDGE_HIGHLIGHT_PULSE_AMPLITUDE;

        ctx.shadowColor = EDGE_HIGHLIGHT_COLOR;
        ctx.shadowBlur = currentBlur;

        ctx.strokeStyle = EDGE_HIGHLIGHT_COLOR;
        ctx.lineWidth = EDGE_HIGHLIGHT_WIDTH;

        ctx.beginPath();
        ctx.rect(x, y, cellSize, cellSize);
        ctx.stroke();

        ctx.shadowBlur = 0;
    }
}
