import { Injectable, OnDestroy, effect, inject } from '@angular/core';
import { BoardStateService } from '@app/services/board-engine/board-state.service';
import { AvatarRendererService } from '@app/services/rendering/element-renderers/avatar-renderer.service';
import { HighlightRendererService } from '@app/services/rendering/element-renderers/highlight-renderer.service';
import { ItemRendererService } from '@app/services/rendering/element-renderers/item-renderer.service';
import { TileRendererService } from '@app/services/rendering/element-renderers/tile-renderer.service';
import { ZIndex } from '@app/shared/constants/canvas-constants';
import { CanvasItem, CanvasTile } from '@app/shared/interfaces/canvas/canvas.interface';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { Subject, filter, takeUntil } from 'rxjs';
import { PathRendererService } from './element-renderers/path-renderer.service';

@Injectable({
    providedIn: 'root',
})
export class GameCanvasRendererService implements OnDestroy {
    protected isInitialized = false;
    protected readonly boardService = inject(BoardStateService);
    protected readonly tileRenderer = inject(TileRendererService);
    protected readonly highlightRenderer = inject(HighlightRendererService);
    protected readonly itemRenderer = inject(ItemRendererService);
    protected readonly avatarRenderer = inject(AvatarRendererService);
    protected readonly pathRenderer = inject(PathRendererService);

    private readonly dirtyPositionsSubject = new Subject<Set<Position>>();
    private readonly pathUpdateSubject = new Subject<Position[]>();
    private readonly destroy$ = new Subject<void>();

    constructor() {
        this.setupSubscriptions();

        effect(() => {
            const boardState = this.boardService.state();
            if (this.isInitialized && boardState !== null) {
                const gridSize = this.boardService.getGridSize();
                const allPositions = new Set<Position>();

                for (let row = 0; row < gridSize; row++) {
                    for (let col = 0; col < gridSize; col++) {
                        allPositions.add({ row, col });
                    }
                }

                this.updateDirtyPositions(allPositions);
            }
        });
    }

    async initializeAfterView(canvasRef: HTMLCanvasElement): Promise<void> {
        const tileCanvas = canvasRef;
        this.initializeTileCanvas(tileCanvas);

        const containerDiv = this.createCanvasContainer(tileCanvas);
        this.setupTileCanvas(tileCanvas);
        this.setupHighlightCanvas(containerDiv);
        this.setupPathCanvas(containerDiv);
        this.setupItemCanvas(containerDiv);
        this.setupAvatarCanvas(containerDiv);

        this.isInitialized = true;
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
        this.dirtyPositionsSubject.complete();
        this.pathUpdateSubject.complete();
    }

    getGridIndex(x: number, y: number): Position {
        this.validateInitialization();
        return this.tileRenderer.getGridIndex(x, y);
    }

    updateDirtyPositions(dirtyPositions: Set<Position>): void {
        if (dirtyPositions.size > 0) {
            this.dirtyPositionsSubject.next(dirtyPositions);
        }
    }

    updatePathPositions(path: Position[]): void {
        this.pathUpdateSubject.next(path);
    }

    async update(dirtyRegions: Set<Position>): Promise<void> {
        if (dirtyRegions.size === 0) return Promise.resolve();

        this.validateInitialization();

        await this.tileRenderer.update(dirtyRegions);

        await this.itemRenderer.update(dirtyRegions);

        await this.updateHighlights(dirtyRegions);

        return Promise.resolve();
    }

    async updatePath(path: Position[]): Promise<void> {
        if (!path.length) return Promise.resolve();

        this.validateInitialization();
        return this.pathRenderer.update(path);
    }

    setHighlightedPositions(positions: Position[]): void {
        this.highlightRenderer.setHighlightedPositions(positions);
    }

    addHighlightedPosition(position: Position): void {
        this.highlightRenderer.addHighlightedPosition(position);
    }

    clearAllHighlights(): void {
        this.highlightRenderer.clearAllHighlights();
    }

    async updateItemView(item: CanvasItem): Promise<void> {
        return this.itemRenderer.updateItemView(item);
    }

    async updateTileView(tile: CanvasTile): Promise<void> {
        return this.tileRenderer.updateTileView(tile);
    }

    async updateHighlights(dirtyRegions: Set<Position>): Promise<void> {
        if (!dirtyRegions.size) return Promise.resolve();
        return this.highlightRenderer.update(dirtyRegions);
    }

    protected validateInitialization(): void {
        if (!this.isInitialized) {
            throw new Error('Canvas has not been initialized');
        }
    }

    protected initializeTileCanvas(tileCanvas: HTMLCanvasElement): void {
        this.tileRenderer.initializeCanvas(tileCanvas, ZIndex.TILE);
    }

    protected createCanvasContainer(tileCanvas: HTMLCanvasElement): HTMLDivElement {
        const containerDiv = document.createElement('div');
        containerDiv.style.position = 'relative';
        containerDiv.style.width = `${tileCanvas.width}px`;
        containerDiv.style.height = `${tileCanvas.height}px`;

        if (tileCanvas.parentNode) {
            tileCanvas.parentNode.insertBefore(containerDiv, tileCanvas);
            containerDiv.appendChild(tileCanvas);
        } else {
            throw new Error('Tile canvas has no parent node');
        }

        return containerDiv;
    }

    protected setupTileCanvas(tileCanvas: HTMLCanvasElement): void {
        tileCanvas.style.position = 'absolute';
        tileCanvas.style.top = '0';
        tileCanvas.style.left = '0';
    }

    protected setupHighlightCanvas(containerDiv: HTMLDivElement): void {
        const highlightCanvas = document.createElement('canvas');
        this.highlightRenderer.initializeCanvas(highlightCanvas, ZIndex.HIGHLIGHT, 'none');

        highlightCanvas.style.position = 'absolute';
        highlightCanvas.style.top = '0';
        highlightCanvas.style.left = '0';

        containerDiv.appendChild(highlightCanvas);
    }

    protected setupPathCanvas(containerDiv: HTMLDivElement): void {
        const pathCanvas = document.createElement('canvas');
        this.pathRenderer.initializeCanvas(pathCanvas, ZIndex.PATH, 'none');

        pathCanvas.style.position = 'absolute';
        pathCanvas.style.top = '0';
        pathCanvas.style.left = '0';

        containerDiv.appendChild(pathCanvas);
    }

    protected setupItemCanvas(containerDiv: HTMLDivElement): void {
        const itemCanvas = document.createElement('canvas');
        this.itemRenderer.initializeCanvas(itemCanvas, ZIndex.ITEM, 'none');

        itemCanvas.style.position = 'absolute';
        itemCanvas.style.top = '0';
        itemCanvas.style.left = '0';

        containerDiv.appendChild(itemCanvas);
    }

    protected setupAvatarCanvas(containerDiv: HTMLDivElement): void {
        const avatarCanvas = document.createElement('canvas');
        this.avatarRenderer.initializeCanvas(avatarCanvas, ZIndex.AVATAR, 'none');

        avatarCanvas.style.position = 'absolute';
        avatarCanvas.style.top = '0';
        avatarCanvas.style.left = '0';

        containerDiv.appendChild(avatarCanvas);
    }

    private setupSubscriptions(): void {
        this.boardService
            .getDirtyPositions()
            .pipe(
                takeUntil(this.destroy$),
                filter(() => this.isInitialized),
            )
            .subscribe((positions) => {
                if (positions.length > 0) {
                    const dirtySet = new Set<Position>(positions);
                    void this.update(dirtySet);
                }
            });

        this.pathUpdateSubject
            .pipe(
                takeUntil(this.destroy$),
                filter(() => this.isInitialized),
            )
            .subscribe((path) => {
                void this.updatePath(path);
            });

        this.dirtyPositionsSubject
            .pipe(
                takeUntil(this.destroy$),
                filter(() => this.isInitialized),
            )
            .subscribe((dirtyPositions) => {
                void this.update(dirtyPositions);
            });
    }
}
