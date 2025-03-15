import { inject, Injectable, NgZone, OnDestroy } from '@angular/core';

import { DEFAULT_PATH_RENDER_OPTIONS, HIDDEN_STYLE_VALUE } from '@app/constants/canvas-core.constants';
import { Direction, LineParameters, PATH_RENDERER_CONFIG, PathRendererConfig } from '@app/constants/canvas-renderers.constants';
import { CanvasCoordinate, PathRenderOptions } from '@app/interfaces/canvas.interface';
import { Position } from '@app/interfaces/game.interface';
import { BoardStateService } from '@app/services/board-state.service';
import { BehaviorSubject, merge, Observable, Subject, Subscription } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';
import { BaseRenderer } from './base-renderer.service';

@Injectable({
    providedIn: 'root',
})
export class PathRendererService implements OnDestroy {
    private readonly config: PathRendererConfig;
    private readonly pathState$: BehaviorSubject<Position[]>;
    private readonly cancelOperation$: Subject<void>;
    private operationSubscription?: Subscription;

    private readonly ngZone = inject(NgZone);
    private readonly boardService = inject(BoardStateService);
    private readonly baseRenderer: BaseRenderer;

    constructor() {
        this.config = PATH_RENDERER_CONFIG;
        this.pathState$ = new BehaviorSubject<Position[]>([]);
        this.cancelOperation$ = new Subject<void>();
        this.operationSubscription = undefined;
        this.baseRenderer = new BaseRenderer(this.boardService);
    }

    get canvas(): HTMLCanvasElement | null {
        return this.baseRenderer.canvas;
    }

    get cellSize(): number {
        return this.baseRenderer.cellSize;
    }

    ngOnDestroy(): void {
        if (this.operationSubscription) {
            this.operationSubscription.unsubscribe();
        }
        this.cancelOperation$.next();
        this.cancelOperation$.complete();
        this.pathState$.complete();
        this.baseRenderer.destroy();
    }

    initializeCanvas(canvas: HTMLCanvasElement, zIndex: number, pointerEvents = HIDDEN_STYLE_VALUE): void {
        this.baseRenderer.initializeCanvas(canvas, zIndex, pointerEvents);
    }

    async update(path: Position[], options: PathRenderOptions = DEFAULT_PATH_RENDER_OPTIONS): Promise<void> {
        try {
            await this.validateAndPrepare();
            if (!this.isValidPath(path)) return;
            await this.executePathUpdate(path, options);
        } catch (error: unknown) {
            this.handleUpdateError(error);
        }
    }

    private async validateAndPrepare(): Promise<void> {
        this.baseRenderer.validateInitialization();
        if (!this.baseRenderer.getContext() || !this.canvas) {
            throw new Error('Canvas context or canvas not available');
        }
    }

    private isValidPath(path: Position[]): boolean {
        return path.length >= 2;
    }

    private async executePathUpdate(path: Position[], options: PathRenderOptions): Promise<void> {
        this.resetCurrentOperation();
        await this.performPathRendering(path, options);
    }

    private resetCurrentOperation(): void {
        this.cancelOperation$.next();
        if (this.operationSubscription) {
            this.operationSubscription.unsubscribe();
        }
    }

    private async performPathRendering(path: Position[], options: PathRenderOptions): Promise<void> {
        if (options.clearBeforeDraw) {
            this.baseRenderer.clearCanvas();
        }

        this.pathState$.next([...path]);
        return this.createRenderingPromise(path);
    }

    private async createRenderingPromise(path: Position[]): Promise<void> {
        return new Promise<void>((resolve, reject) => {
            this.ngZone.runOutsideAngular(() => {
                this.operationSubscription = this.createPathRenderObservable(path)
                    .pipe(
                        takeUntil(merge(this.cancelOperation$, this.baseRenderer.getDestroySubject())),
                        finalize(() => resolve()),
                    )
                    .subscribe({
                        error: (err) => reject(this.wrapError(err)),
                    });
            });
        });
    }

    private wrapError(error: unknown): Error {
        return error instanceof Error ? error : new Error(JSON.stringify(error, null, 2));
    }

    private handleUpdateError(error: unknown): never {
        const message = error instanceof Error ? error.message : JSON.stringify(error, null, 2);
        throw new Error(`Path update failed: ${message}`);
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
        if (!this.baseRenderer.getContext() || !this.canvas || path.length < 2) return;

        try {
            for (let i = 0; i < path.length - 1; i++) {
                const current = path[i];
                const next = path[i + 1];
                const isTurn = this.isTurn(path, i);
                const direction = current.col === next.col ? Direction.Vertical : Direction.Horizontal;

                this.drawDottedLine(current, next, isTurn, direction);
            }
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : JSON.stringify(error, null, 2);
            throw new Error(`Failed to draw dotted path: ${message}`);
        }
    }

    private calculateCoordinates(position: Position): CanvasCoordinate {
        const tileSize = this.cellSize;
        return {
            x: (position.col + this.config.half) * tileSize,
            y: (position.row + this.config.half) * tileSize,
        };
    }

    private calculateLineParameters(start: CanvasCoordinate, end: CanvasCoordinate): LineParameters {
        const dx = end.x - start.x;
        const dy = end.y - start.y;
        const distance = Math.sqrt(dx * dx + dy * dy);
        const dotCount = Math.floor(distance / this.config.dotSpacing);
        return { dx, dy, distance, dotCount };
    }

    private drawDotsAlongLine(start: CanvasCoordinate, params: LineParameters, dotRadius: number, direction: Direction): void {
        for (let i = 0; i <= params.dotCount; i++) {
            const t = params.dotCount === 0 ? 0 : i / params.dotCount;
            const x = start.x + params.dx * t;
            const y = start.y + params.dy * t;
            this.drawDot(x, y, dotRadius);
            const isEndpoint = i === 0 || i === params.dotCount;
            if (isEndpoint && direction === Direction.Horizontal) {
                this.drawInnerDot(x, y, dotRadius);
            }
        }
    }

    private drawDottedLine(from: Position, to: Position, isTurn: boolean, direction: Direction): void {
        const ctx = this.baseRenderer.getContext();
        if (!ctx || !this.canvas) return;
        try {
            const start = this.calculateCoordinates(from);
            const end = this.calculateCoordinates(to);
            const lineParams = this.calculateLineParameters(start, end);
            const dotRadius = isTurn ? this.config.turnDotRadius : this.config.dotRadius;
            this.drawDotsAlongLine(start, lineParams, dotRadius, direction);
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : JSON.stringify(error, null, 2);
            throw new Error(`Failed to draw dotted line: ${message}`);
        }
    }

    private drawDot(x: number, y: number, radius: number): void {
        const ctx = this.baseRenderer.getContext();
        if (!ctx) return;

        ctx.beginPath();
        ctx.arc(x, y, radius, 0, this.config.fullCircle);
        ctx.fillStyle = this.config.fillColor;
        ctx.fill();
        ctx.lineWidth = this.config.lineWidth;
        ctx.strokeStyle = this.config.strokeColor;
        ctx.stroke();
    }

    private drawInnerDot(x: number, y: number, outerRadius: number): void {
        const ctx = this.baseRenderer.getContext();
        if (!ctx) return;

        const innerRadius = outerRadius * this.config.innerDotRatio;
        ctx.beginPath();
        ctx.arc(x, y, innerRadius, 0, this.config.fullCircle);
        ctx.fillStyle = this.config.fillColor;
        ctx.fill();
        ctx.lineWidth = this.config.lineWidth;
        ctx.strokeStyle = this.config.strokeColor;
        ctx.stroke();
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
