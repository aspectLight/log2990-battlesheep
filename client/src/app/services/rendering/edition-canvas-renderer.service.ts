import { Injectable, inject } from '@angular/core';
import { BoardStateService } from '@app/services/board-engine/board-state.service';
import { ItemRendererService } from '@app/services/rendering/element-renderers/item-renderer.service';
import { TileRendererService } from '@app/services/rendering/element-renderers/tile-renderer.service';
import { ZIndex } from '@app/shared/constants/canvas-constants';
import { CanvasItem, CanvasTile } from '@app/shared/interfaces/canvas/canvas.interface';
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
        this.tileRenderer.initializeCanvas(tileCanvas, ZIndex.TILE);

        const itemCanvas = document.createElement('canvas');
        this.itemRenderer.initializeCanvas(itemCanvas, ZIndex.ITEM, 'none');
        canvasRef.parentNode?.insertBefore(itemCanvas, tileCanvas.nextSibling);

        this.isInitialized = true;

        this.boardService.addObserver(this);

        if (this.boardService.state() !== null) {
            await this.boardService.initialRender();
        }
    }

    getGridIndex(x: number, y: number): Position {
        this.validateInitialization();
        return this.tileRenderer.getGridIndex(x, y);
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

    async updateItemView(item: CanvasItem): Promise<void> {
        this.validateInitialization();
        await this.itemRenderer.updateItemView(item);
    }

    async updateTileView(tile: CanvasTile): Promise<void> {
        this.validateInitialization();
        await this.tileRenderer.updateTileView(tile);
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
}
