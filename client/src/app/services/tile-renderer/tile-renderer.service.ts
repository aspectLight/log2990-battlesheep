import { Injectable, OnDestroy, effect, inject, signal } from '@angular/core';
import { DEFAULT_TILE_RENDER_OPTIONS, HIDDEN_STYLE_VALUE } from '@app/constants/canvas-core.constants';
import { TILE_IMAGES_PATHS } from '@app/constants/images.constants';
import { isOpenDoor } from '@app/guards/door.guard';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { CanvasTile } from '@app/interfaces/game/terrain.interface';
import { BaseRenderer } from '@app/services/base-renderer/base-renderer.service';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { TileRenderOptions } from '@app/types/canvas.type';
import { TileImage } from '@app/types/image.type';
import { DoorState, TileType } from '@common/enums/tile.enum';

@Injectable({
    providedIn: 'root',
})
export class TileRendererService implements OnDestroy {
    private readonly boardService = inject(BoardStateService);
    private readonly baseRenderer: BaseRenderer;
    private readonly isLoadingSignal = signal(true);
    private readonly chunkSize = 50;

    constructor() {
        this.baseRenderer = new BaseRenderer(this.boardService);
        this.setupTileSubscriptions();
    }

    get canvas(): HTMLCanvasElement | null {
        return this.baseRenderer.canvas;
    }

    getBoardState(): BoardStateService {
        return this.boardService;
    }

    initializeCanvas(canvas: HTMLCanvasElement, zIndex: number = 0, pointerEvents: string = HIDDEN_STYLE_VALUE): void {
        this.baseRenderer.initializeCanvas(canvas, zIndex, pointerEvents);
    }

    ngOnDestroy(): void {
        this.baseRenderer.destroy();
    }

    isReady(): boolean {
        return !this.isLoadingSignal();
    }

    async drawImage(position: Position, imageUrl: TileImage, options: TileRenderOptions = DEFAULT_TILE_RENDER_OPTIONS): Promise<void> {
        this.baseRenderer.validateInitialization();
        try {
            await this.validateAndPrepare(position);
            const img = await this.getOrLoadImage(position, imageUrl);
            await this.renderImage(position, img, options);
        } catch (error: unknown) {
            this.handleDrawError(error);
        }
    }

    private resolveImageUrl(position: Position, imageUrl: TileImage): string {
        if (typeof imageUrl === 'string') {
            return imageUrl;
        }
        const tile = this.boardService.getTileAt(position);
        return isOpenDoor(tile) ? imageUrl.open : imageUrl.closed;
    }

    private getTileImageUrl(tile: CanvasTile): string {
        if (tile.type === TileType.Door) {
            const doorImages = TILE_IMAGES_PATHS[TileType.Door] as {
                open: string;
                closed: string;
            };
            return tile.doorState === DoorState.Open ? doorImages.open : doorImages.closed;
        }
        return TILE_IMAGES_PATHS[tile.type] as string;
    }

    private async validateAndPrepare(position: Position): Promise<void> {
        this.baseRenderer.validatePosition(position);
    }

    private async getOrLoadImage(position: Position, imageUrl: TileImage): Promise<HTMLImageElement> {
        const actualImageUrl = this.resolveImageUrl(position, imageUrl);
        return this.baseRenderer.isImageCached(actualImageUrl) ? this.getImageFromCache(actualImageUrl) : this.loadAndCacheImage(actualImageUrl);
    }

    private getImageFromCache(imageUrl: string): HTMLImageElement {
        const cachedImage = this.baseRenderer.getCachedImage(imageUrl);
        if (!cachedImage) {
            throw new Error(`Cached image not found for: ${imageUrl}`);
        }
        return cachedImage;
    }

    private async loadAndCacheImage(imageUrl: string): Promise<HTMLImageElement> {
        const img = await this.baseRenderer.loadImage(imageUrl);
        this.baseRenderer.setCachedImage(imageUrl, img);
        return img;
    }

    private async renderImage(position: Position, img: HTMLImageElement, options: TileRenderOptions): Promise<void> {
        if (options.clearBeforeDraw) {
            this.baseRenderer.clearCanvas();
        }
        this.baseRenderer.drawImageAtPosition(position, img);
    }

    private handleDrawError(error: unknown): never {
        const message = error instanceof Error ? error.message : JSON.stringify(error, null, 2);
        throw new Error(`Failed to draw image: ${message}`);
    }

    private setupTileSubscriptions(): void {
        effect(() => {
            const dirtyRegions = this.boardService.dirtyTiles();
            if (dirtyRegions.size > 0) {
                this.processDirtyTiles(dirtyRegions);
            }
        });
    }

    private async processDirtyTiles(dirtyRegions: Set<Position>): Promise<void> {
        try {
            const positions = Array.from(dirtyRegions);

            if (positions.length === 0) return;

            this.isLoadingSignal.set(true);

            const tileImageMap = await this.preloadTileImages(positions);

            this.renderTileBatch(positions, tileImageMap);
        } finally {
            this.boardService.dirtyTiles.set(new Set());

            this.isLoadingSignal.set(false);
        }
    }

    private async preloadTileImages(positions: Position[]): Promise<Map<string, HTMLImageElement>> {
        this.isLoadingSignal.set(true);

        const tileImageMap = new Map<string, HTMLImageElement>();
        const uniqueUrls = new Set<string>();

        positions.forEach((position) => {
            const tile = this.boardService.getTileAt(position);
            uniqueUrls.add(this.getTileImageUrl(tile));
        });

        try {
            await this.baseRenderer.loadUniqueImages(uniqueUrls, tileImageMap);
            return tileImageMap;
        } finally {
            this.isLoadingSignal.set(false);
        }
    }

    private createChunks(positions: Position[]): Position[][] {
        const chunks: Position[][] = [];
        for (let i = 0; i < positions.length; i += this.chunkSize) {
            chunks.push(positions.slice(i, i + this.chunkSize));
        }
        return chunks;
    }

    private getImageForTile(position: Position, tileImageMap: Map<string, HTMLImageElement>): HTMLImageElement | undefined {
        const tile = this.boardService.getTileAt(position);
        const imageUrl = this.getTileImageUrl(tile);
        return tileImageMap.get(imageUrl) || this.baseRenderer.getCachedImage(imageUrl);
    }

    private renderChunk(chunk: Position[], tileImageMap: Map<string, HTMLImageElement>): void {
        chunk.forEach((position: Position) => {
            const img = this.getImageForTile(position, tileImageMap);
            if (img) {
                this.baseRenderer.drawImageAtPosition(position, img);
            }
        });
    }

    private renderTileBatch(positions: Position[], tileImageMap: Map<string, HTMLImageElement>): void {
        const context = this.baseRenderer.getContext();
        if (!context) return;

        context.save();
        const chunks = this.createChunks(positions);

        const renderChunks = (index = 0) => {
            if (index >= chunks.length) {
                context.restore();
                return;
            }

            this.renderChunk(chunks[index], tileImageMap);

            if (index < chunks.length - 1) {
                requestAnimationFrame(() => renderChunks(index + 1));
            } else {
                context.restore();
            }
        };

        renderChunks();
    }
}
