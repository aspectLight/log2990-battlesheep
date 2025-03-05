import { Injectable, inject } from '@angular/core';
import { BoardStateService } from '@app/services/board-engine/board-state.service';
import { ItemRendererService } from '@app/services/rendering/element-renderers/item-renderer.service';
import { TileRendererService } from '@app/services/rendering/element-renderers/tile-renderer.service';
import { ZIndex } from '@app/shared/constants/canvas-constants';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { DoorState } from '@common/enums/tile.enum';

@Injectable({
    providedIn: 'root',
})
export class EditionCanvasRendererService {
    protected isInitialized = false;
    protected readonly boardService = inject(BoardStateService);
    protected readonly tileRenderer = inject(TileRendererService);
    protected readonly itemRenderer = inject(ItemRendererService);

    async initializeAfterView(canvasRef: HTMLCanvasElement): Promise<void> {
        const tileCanvas = canvasRef;
        this.initializeTileCanvas(tileCanvas);

        const containerDiv = this.createCanvasContainer(tileCanvas);
        this.setupTileCanvas(tileCanvas);
        this.setupItemCanvas(containerDiv);

        this.isInitialized = true;
        this.registerWithBoardService();

        await this.renderInitialState();
    }

    getGridIndex(clientX: number, clientY: number): Position {
        this.validateInitialization();
        return this.tileRenderer.getGridIndex(clientX, clientY);
    }

    async drawImage(position: Position, imageUrl: string | DoorState): Promise<void> {
        this.validateInitialization();
        await this.tileRenderer.drawImage(position, imageUrl);
    }

    async update(dirtyRegions: Set<Position>): Promise<void> {
        this.validateInitialization();

        if (!dirtyRegions.size) return;

        try {
            await this.tileRenderer.update(dirtyRegions);
            await this.itemRenderer.update(dirtyRegions);
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : 'Unknown error';
            throw new Error(`Update failed: ${message}`);
        }
    }

    async captureCanvasAsImage(): Promise<string> {
        this.validateInitialization();

        const tempCanvas = document.createElement('canvas');
        const tempContext = tempCanvas.getContext('2d');

        if (!tempContext) {
            throw new Error('Failed to create temporary canvas context');
        }

        tempCanvas.width = this.tileRenderer.canvas?.width ?? 0;
        tempCanvas.height = this.tileRenderer.canvas?.height ?? 0;

        if (this.tileRenderer.canvas) {
            tempContext.drawImage(this.tileRenderer.canvas, 0, 0);
        }

        if (this.itemRenderer.canvas) {
            tempContext.drawImage(this.itemRenderer.canvas, 0, 0);
        }

        return tempCanvas.toDataURL('image/png');
    }

    protected validateInitialization(): void {
        if (!this.isInitialized) {
            throw new Error('CanvasRenderer not initialized. Call initializeAfterView() first.');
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

    protected registerWithBoardService(): void {
        this.boardService.addObserver(this);
    }

    protected async renderInitialState(): Promise<void> {
        if (this.boardService.state() !== null) {
            await this.boardService.initialRender();
        }
    }
}
