import { Injectable, inject } from '@angular/core';
import { ItemRendererService } from '@app/services/rendering/element-renderers/item-renderer.service';
import { TileRendererService } from '@app/services/rendering/element-renderers/tile-renderer.service';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { DoorState } from '@common/enums/tile.enum';

@Injectable({
    providedIn: 'root',
})
export class EditionCanvasRendererService {
    protected isInitialized = false;
    protected readonly tileRenderer = inject(TileRendererService);
    protected readonly itemRenderer = inject(ItemRendererService);

    async initializeAfterView(canvasRef: HTMLCanvasElement): Promise<void> {
        const tileCanvas = canvasRef;
        this.initializeTileCanvas(tileCanvas);

        const containerDiv = this.createCanvasContainer(tileCanvas);
        this.setupTileCanvas(tileCanvas);
        this.setupItemCanvas(containerDiv);

        this.isInitialized = true;
        await this.handleInitializationComplete();
    }

    getGridIndex(clientX: number, clientY: number): Position {
        this.validateInitialization();
        return this.tileRenderer.getGridIndex(clientX, clientY);
    }

    async drawImage(position: Position, imageUrl: string | DoorState): Promise<void> {
        this.validateInitialization();
        return this.tileRenderer.drawImage(position, imageUrl);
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
            throw new Error('Could not get canvas context');
        }

        ctx.drawImage(tilesCanvas, 0, 0);
        ctx.drawImage(itemsCanvas, 0, 0);

        return resultCanvas.toDataURL('image/png');
    }

    protected validateInitialization(): void {
        if (!this.isInitialized) {
            throw new Error('Canvas has not been initialized');
        }
    }

    protected initializeTileCanvas(tileCanvas: HTMLCanvasElement): void {
        this.tileRenderer.initializeCanvas(tileCanvas, 0);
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
        this.itemRenderer.initializeCanvas(itemCanvas, 1, 'none');

        itemCanvas.style.position = 'absolute';
        itemCanvas.style.top = '0';
        itemCanvas.style.left = '0';

        containerDiv.appendChild(itemCanvas);
    }

    protected async handleInitializationComplete(): Promise<void> {
        const boardState = this.tileRenderer.getBoardState();
        if (boardState) {
            await boardState.markAllPositionsDirty();
        }
    }
}
