import { Injectable, OnDestroy, effect, inject } from '@angular/core';
import { BoardStateService } from '@app/services/board-engine/board-state.service';
import { ItemRendererService } from '@app/services/rendering/element-renderers/item-renderer.service';
import { TileRendererService } from '@app/services/rendering/element-renderers/tile-renderer.service';
import { ZIndex } from '@app/shared/constants/canvas-constants';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { DoorState } from '@common/enums/tile.enum';
import { Subject, filter, takeUntil } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class EditionCanvasRendererService implements OnDestroy {
    protected isInitialized = false;
    protected readonly boardService = inject(BoardStateService);
    protected readonly tileRenderer = inject(TileRendererService);
    protected readonly itemRenderer = inject(ItemRendererService);

    private readonly dirtyPositionsSubject = new Subject<Set<Position>>();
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

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
        this.dirtyPositionsSubject.complete();
    }

    async initializeAfterView(canvasRef: HTMLCanvasElement): Promise<void> {
        const tileCanvas = canvasRef;
        this.initializeTileCanvas(tileCanvas);

        const containerDiv = this.createCanvasContainer(tileCanvas);
        this.setupTileCanvas(tileCanvas);
        this.setupItemCanvas(containerDiv);

        this.isInitialized = true;
    }

    getGridIndex(clientX: number, clientY: number): Position {
        this.validateInitialization();
        return this.tileRenderer.getGridIndex(clientX, clientY);
    }

    async drawImage(position: Position, imageUrl: string | DoorState): Promise<void> {
        this.validateInitialization();
        return this.tileRenderer.drawImage(position, imageUrl);
    }

    updateDirtyPositions(dirtyPositions: Set<Position>): void {
        if (dirtyPositions.size > 0) {
            this.dirtyPositionsSubject.next(dirtyPositions);
        }
    }

    async update(dirtyRegions: Set<Position>): Promise<void> {
        if (dirtyRegions.size === 0) return Promise.resolve();

        this.validateInitialization();

        await this.tileRenderer.update(dirtyRegions);
        await this.itemRenderer.update(dirtyRegions);

        return Promise.resolve();
    }

    async captureCanvasAsImage(): Promise<string> {
        this.validateInitialization();

        const tilesCanvas = this.tileRenderer.canvas;
        const itemsCanvas = this.itemRenderer.canvas;

        if (!tilesCanvas || !itemsCanvas) {
            throw new Error('Canvases not initialized');
        }

        const resultCanvas = document.createElement('canvas');
        resultCanvas.width = tilesCanvas.width;
        resultCanvas.height = tilesCanvas.height;

        const ctx = resultCanvas.getContext('2d');
        if (!ctx) {
            throw new Error('Failed to get 2D context');
        }

        ctx.drawImage(tilesCanvas, 0, 0);
        ctx.drawImage(itemsCanvas, 0, 0);

        return resultCanvas.toDataURL('image/png');
    }

    protected validateInitialization(): void {
        if (!this.isInitialized) {
            throw new Error('EditionCanvasRenderer not initialized. Call initializeAfterView() first.');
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

    protected setupItemCanvas(containerDiv: HTMLDivElement): void {
        const itemCanvas = document.createElement('canvas');
        this.itemRenderer.initializeCanvas(itemCanvas, ZIndex.ITEM, 'none');

        itemCanvas.style.position = 'absolute';
        itemCanvas.style.top = '0';
        itemCanvas.style.left = '0';

        containerDiv.appendChild(itemCanvas);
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
