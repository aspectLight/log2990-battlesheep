import { Injectable, OnDestroy } from '@angular/core';

import { DEFAULT_PATH_RENDER_OPTIONS, HIDDEN_STYLE_VALUE } from '@app/constants/canvas-core.constants';
import { PATH_RENDERER_CONFIG } from '@app/constants/canvas-renderers.constants';
import { Direction } from '@app/enums/canvas.enum';
import { CanvasCoordinate, LineParameters, Position } from '@app/interfaces/core/coordinate.interface';
import { PathRendererConfig } from '@app/interfaces/ui/canvas.interface';

import { BaseRenderer } from '@app/services/base-renderer/base-renderer.service';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { PathRenderOptions } from '@app/types/canvas.type';
import { BehaviorSubject, merge, Observable, Subject, Subscription } from 'rxjs';
import { finalize, takeUntil } from 'rxjs/operators';

@Injectable({
    providedIn: 'root',
})
export class PathRendererService implements OnDestroy {
    private readonly config: PathRendererConfig;
    private readonly pathState$: BehaviorSubject<Position[]>;
    private readonly cancelOperation$: Subject<void>;
    private operationSubscription?: Subscription;

    private readonly baseRenderer: BaseRenderer;

    constructor(boardService: BoardStateService) {
        this.baseRenderer = new BaseRenderer(boardService);

        this.config = PATH_RENDERER_CONFIG;
        this.pathState$ = new BehaviorSubject<Position[]>([]);
        this.cancelOperation$ = new Subject<void>();
        this.operationSubscription = undefined;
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
        } catch {
            // Silently handle the error - do nothing
        }
    }

    private async validateAndPrepare(): Promise<void> {
        try {
            this.baseRenderer.validateInitialization();
            if (!this.baseRenderer.getContext() || !this.canvas) {
                return;
            }
        } catch {
            // Silently handle the error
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
        return new Promise<void>((resolve) => {
            this.operationSubscription = this.createPathRenderObservable(path)
                .pipe(
                    takeUntil(merge(this.cancelOperation$, this.baseRenderer.getDestroySubject())),
                    finalize(() => resolve()),
                )
                .subscribe({
                    error: () => {
                        resolve();
                    },
                });
        });
    }

    private createPathRenderObservable(path: Position[]): Observable<void> {
        return new Observable<void>((observer) => {
            try {
                this.drawDottedPath(path);
                observer.next();
                observer.complete();
            } catch {
                observer.complete();
            }
        });
    }

    private drawDottedPath(path: Position[]): void {
        const isShortPath = path.length < 2;
        const isContextValid = this.baseRenderer.getContext() && this.canvas;
        if (!isContextValid || isShortPath) return;

        try {
            for (let i = 0; i < path.length - 1; i++) {
                const current = path[i];
                const next = path[i + 1];
                const isTurn = this.isTurn(path, i);
                const direction = current.col === next.col ? Direction.Vertical : Direction.Horizontal;

                this.drawDottedLine(current, next, isTurn, direction);
            }
        } catch {
            // Just silently handle the error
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
            const position: CanvasCoordinate = {
                x: start.x + params.dx * t,
                y: start.y + params.dy * t,
            };
            this.drawDot(position, dotRadius);
            const isEndpoint = i === 0 || i === params.dotCount;
            if (isEndpoint && direction === Direction.Horizontal) {
                this.drawInnerDot(position, dotRadius);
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
        } catch {
            // Just silently handle the error
        }
    }

    private drawDot(position: CanvasCoordinate, radius: number): void {
        const ctx = this.baseRenderer.getContext();
        if (!ctx) return;

        ctx.beginPath();
        ctx.arc(position.x, position.y, radius, 0, this.config.fullCircle);
        ctx.fillStyle = this.config.fillColor;
        ctx.fill();
        ctx.lineWidth = this.config.lineWidth;
        ctx.strokeStyle = this.config.strokeColor;
        ctx.stroke();
    }

    private drawInnerDot(position: CanvasCoordinate, outerRadius: number): void {
        const ctx = this.baseRenderer.getContext();
        if (!ctx) return;

        const innerRadius = outerRadius * this.config.innerDotRatio;
        ctx.beginPath();
        ctx.arc(position.x, position.y, innerRadius, 0, this.config.fullCircle);
        ctx.fillStyle = this.config.fillColor;
        ctx.fill();
        ctx.lineWidth = this.config.lineWidth;
        ctx.strokeStyle = this.config.strokeColor;
        ctx.stroke();
    }

    private isTurn(path: Position[], index: number): boolean {
        const isShortPath = path.length < this.config.minTurnPathLength;
        const isEdge = index === 0 || index >= path.length - 1;
        if (isShortPath || isEdge) {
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
