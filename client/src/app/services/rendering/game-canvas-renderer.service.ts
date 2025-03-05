import { Injectable, inject } from '@angular/core';
import { BoardStateService } from '@app/services/board-engine/board-state.service';
import { AvatarRendererService } from '@app/services/rendering/element-renderers/avatar-renderer.service';
import { HighlightRendererService } from '@app/services/rendering/element-renderers/highlight-renderer.service';
import { ItemRendererService } from '@app/services/rendering/element-renderers/item-renderer.service';
import { TileRendererService } from '@app/services/rendering/element-renderers/tile-renderer.service';
import { ZIndex } from '@app/shared/constants/canvas-constants';
import { Avatar } from '@app/shared/enums/avatar.enum';
import { CanvasItem, CanvasTile } from '@app/shared/interfaces/canvas/canvas.interface';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { PathRendererService } from './element-renderers/path-renderer.service';

@Injectable({
    providedIn: 'root',
})
export class GameCanvasRendererService {
    protected isInitialized = false;
    protected readonly boardService = inject(BoardStateService);
    protected readonly tileRenderer = inject(TileRendererService);
    protected readonly highlightRenderer = inject(HighlightRendererService);
    protected readonly itemRenderer = inject(ItemRendererService);
    protected readonly avatarRenderer = inject(AvatarRendererService);
    protected readonly pathRenderer = inject(PathRendererService);

    async initializeAfterView(canvasRef: HTMLCanvasElement): Promise<void> {
        const tileCanvas = canvasRef;
        this.tileRenderer.initializeCanvas(tileCanvas, ZIndex.TILE);

        const highlightCanvas = document.createElement('canvas');
        this.highlightRenderer.initializeCanvas(highlightCanvas, ZIndex.HIGHLIGHT, 'none');
        canvasRef.parentNode?.insertBefore(highlightCanvas, canvasRef.nextSibling);

        const pathCanvas = document.createElement('canvas');
        this.pathRenderer.initializeCanvas(pathCanvas, ZIndex.PATH, 'none');
        canvasRef.parentNode?.insertBefore(pathCanvas, highlightCanvas.nextSibling);

        const itemCanvas = document.createElement('canvas');
        this.itemRenderer.initializeCanvas(itemCanvas, ZIndex.ITEM, 'none');
        canvasRef.parentNode?.insertBefore(itemCanvas, pathCanvas.nextSibling);

        const avatarCanvas = document.createElement('canvas');
        this.avatarRenderer.initializeCanvas(avatarCanvas, ZIndex.AVATAR, 'none');
        canvasRef.parentNode?.insertBefore(avatarCanvas, itemCanvas.nextSibling);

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

    async update(dirtyRegions: Set<Position>): Promise<void> {
        this.validateInitialization();

        if (!dirtyRegions.size) return;

        try {
            await this.tileRenderer.update(dirtyRegions);
            await this.highlightRenderer.update(dirtyRegions);
            await this.itemRenderer.update(dirtyRegions);
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : 'Unknown error';
            throw new Error(`Update failed: ${message}`);
        }
    }

    async updateHighlights(dirtyRegions: Set<Position>): Promise<void> {
        this.validateInitialization();

        if (!dirtyRegions.size) return;

        try {
            await this.highlightRenderer.update(dirtyRegions);
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : 'Unknown error';
            throw new Error(`Highlight update failed: ${message}`);
        }
    }

    async updatePath(path: Position[]): Promise<void> {
        this.validateInitialization();

        try {
            await this.pathRenderer.update(path);
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : 'Unknown error';
            throw new Error(`Path update failed: ${message}`);
        }
    }

    setHighlightedPositions(positions: Position[]): void {
        this.validateInitialization();
        this.highlightRenderer.setHighlightedPositions(positions);
    }

    addHighlightedPosition(position: Position): void {
        this.validateInitialization();
        this.highlightRenderer.addHighlightedPosition(position);
    }

    clearAllHighlights(): void {
        this.validateInitialization();
        this.highlightRenderer.clearAllHighlights();
    }

    async updateItemView(item: CanvasItem): Promise<void> {
        this.validateInitialization();
        await this.itemRenderer.updateItemView(item);
    }

    async updateTileView(tile: CanvasTile): Promise<void> {
        this.validateInitialization();
        await this.tileRenderer.updateTileView(tile);
    }

    async animateAvatarMovement(positions: Position[], avatarType: Avatar): Promise<void> {
        this.validateInitialization();
        await this.avatarRenderer.animateAvatarMovement(positions, avatarType);
    }

    protected validateInitialization(): void {
        if (!this.isInitialized) {
            throw new Error('CanvasRenderer not initialized. Call initializeAfterView() first.');
        }
    }
}
