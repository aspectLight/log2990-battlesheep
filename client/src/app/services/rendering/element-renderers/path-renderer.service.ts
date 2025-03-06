import { Injectable, NgZone, OnDestroy } from '@angular/core';
import { BoardStateService } from '@app/services/board-engine/board-state.service';
import { BaseRendererService } from '@app/services/rendering/element-renderers/base-renderer.service';
import { DEFAULT_PATH_RENDER_OPTIONS, PathRenderOptions } from '@app/shared/constants/canvas-constants';
import { PATH_RENDERER_CONFIG } from '@app/shared/constants/path-renderer.constants';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { BehaviorSubject, Observable, Subject, Subscription, merge } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';

@Injectable({
    providedIn: 'root',
})
export class PathRendererService extends BaseRendererService implements OnDestroy {
    private readonly config = PATH_RENDERER_CONFIG;
    private readonly pathState$ = new BehaviorSubject<Position[]>([]);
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
        this.pathState$.complete();

        if (this.operationSubscription) {
            this.operationSubscription.unsubscribe();
        }

        super.ngOnDestroy();
    }

    override initializeCanvas(canvas: HTMLCanvasElement, zIndex: number, pointerEvents = 'auto'): void {
        super.initializeCanvas(canvas, zIndex, pointerEvents);
    }

    async update(path: Position[], options: PathRenderOptions = DEFAULT_PATH_RENDER_OPTIONS): Promise<void> {
        this.validateInitialization();

        if (!this.canvasContext || !this.canvas) return;

        this.cancelOperation$.next();
        this.pathState$.next([...path]);

        try {
            if (options.clearBeforeDraw) {
                this.clearCanvas();
            }

            if (path.length < 2) return;

            return new Promise<void>((resolve, reject) => {
                if (this.operationSubscription) {
                    this.operationSubscription.unsubscribe();
                }

                this.ngZone.runOutsideAngular(() => {
                    this.operationSubscription = this.createPathRenderObservable(path)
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
            throw new Error(`Path update failed: ${message}`);
        }
    }

    private createPathRenderObservable(path: Position[]): Observable<void> {
        return new Observable<void>((observer) => {
            try {
                this.drawDottedPath(path);
                observer.next();
                observer.complete();
            } catch (error) {
                observer.error(error);
            }
        });
    }

    private drawDottedPath(path: Position[]): void {
        if (!this.canvasContext || !this.canvas || path.length < 2) return;

        try {
            for (let i = 0; i < path.length - 1; i++) {
                const current = path[i];
                const next = path[i + 1];
                const isTurn = this.isTurn(path, i);
                const direction = current.col === next.col ? 'vertical' : 'horizontal';

                this.drawDottedLine(current, next, isTurn, direction);
            }
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : String(error);
            throw new Error(`Failed to draw dotted path: ${message}`);
        }
    }

    private drawDottedLine(from: Position, to: Position, isTurn: boolean, direction: 'horizontal' | 'vertical'): void {
        if (!this.canvasContext || !this.canvas) return;

        try {
            const tileSize = this.cellSize;
            const startX = (from.col + this.config.half) * tileSize;
            const startY = (from.row + this.config.half) * tileSize;
            const endX = (to.col + this.config.half) * tileSize;
            const endY = (to.row + this.config.half) * tileSize;

            const dx = endX - startX;
            const dy = endY - startY;
            const distance = Math.sqrt(dx * dx + dy * dy);
            const dotCount = Math.floor(distance / this.config.dotSpacing);
            const dotRadius = isTurn ? this.config.turnDotRadius : this.config.dotRadius;

            for (let i = 0; i <= dotCount; i++) {
                const t = dotCount === 0 ? 0 : i / dotCount;
                const x = startX + dx * t;
                const y = startY + dy * t;

                this.drawDot(x, y, dotRadius);

                const isEndpoint = i === 0 || i === dotCount;
                if (isEndpoint && direction === 'horizontal') {
                    this.drawInnerDot(x, y, dotRadius);
                }
            }
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : String(error);
            throw new Error(`Failed to draw dotted line: ${message}`);
        }
    }

    private drawDot(x: number, y: number, radius: number): void {
        if (!this.canvasContext) return;

        this.canvasContext.beginPath();
        this.canvasContext.arc(x, y, radius, 0, this.config.fullCircle);
        this.canvasContext.fillStyle = this.config.fillColor;
        this.canvasContext.fill();
        this.canvasContext.lineWidth = this.config.lineWidth;
        this.canvasContext.strokeStyle = this.config.strokeColor;
        this.canvasContext.stroke();
    }

    private drawInnerDot(x: number, y: number, outerRadius: number): void {
        if (!this.canvasContext) return;

        const innerRadius = outerRadius * this.config.innerDotRatio;
        this.canvasContext.beginPath();
        this.canvasContext.arc(x, y, innerRadius, 0, this.config.fullCircle);
        this.canvasContext.fillStyle = this.config.fillColor;
        this.canvasContext.fill();
        this.canvasContext.lineWidth = this.config.lineWidth;
        this.canvasContext.strokeStyle = this.config.strokeColor;
        this.canvasContext.stroke();
    }

    private isTurn(path: Position[], index: number): boolean {
        if (path.length < this.config.minTurnPathLength || index === 0 || index >= path.length - 1) {
            return false;
        }

        const prev = path[index - 1];
        const current = path[index];
        const next = path[index + 1];

        const prevHorizontal = prev.col === current.col;
        const nextHorizontal = current.col === next.col;

        return prevHorizontal !== nextHorizontal;
    }
}
