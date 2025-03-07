import { Injectable, NgZone, OnDestroy, effect, inject } from '@angular/core';
import { BoardStateService } from '@app/services/core/board-engine/board-state.service';
import { TILE_IMAGES_PATHS } from '@app/shared/constants/assets/images.constants';
import { BATCH_RENDER_THRESHOLD, DEFAULT_TILE_RENDER_OPTIONS, NONE_STYLE, TileRenderOptions } from '@app/shared/constants/canvas-constants';
import { isDoor, isOpenDoor } from '@app/shared/guards/door.guard';
import { CanvasTile } from '@app/shared/interfaces/canvas/canvas.interface';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { BaseRenderer } from './base-renderer.service';

@Injectable({
    providedIn: 'root',
})
export class TileRendererService implements OnDestroy {
    private readonly ngZone = inject(NgZone);
    private readonly boardService = inject(BoardStateService);
    private readonly baseRenderer: BaseRenderer;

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

    initializeCanvas(canvas: HTMLCanvasElement, zIndex: number = 0, pointerEvents: string = NONE_STYLE): void {
        this.baseRenderer.initializeCanvas(canvas, zIndex, pointerEvents);
    }

    ngOnDestroy(): void {
        this.baseRenderer.destroy();
    }

    async updateTileView(tile: CanvasTile): Promise<void> {
        this.baseRenderer.validateInitialization();

        try {
            let imageUrl: string;
            if (isDoor(tile)) {
                const doorImages = TILE_IMAGES_PATHS[TileType.Door] as {
                    open: string;
                    closed: string;
                };
                imageUrl = tile.doorState === DoorState.Open ? doorImages.open : doorImages.closed;
            } else {
                imageUrl = TILE_IMAGES_PATHS[tile.type] as string;
            }

            if (!imageUrl) {
                throw new Error(`No image found for tile type: ${tile.type}`);
            }

            await this.drawImage(tile.position, imageUrl);
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : JSON.stringify(error, null, 2);
            throw new Error(`Failed to update tile view: ${message}`);
        }
    }

    async drawImage(position: Position, imageUrl: string | DoorState, options: TileRenderOptions = DEFAULT_TILE_RENDER_OPTIONS): Promise<void> {
        this.baseRenderer.validateInitialization();
        try {
            await this.validateAndPrepare(position);
            const img = await this.getOrLoadImage(position, imageUrl);
            await this.renderImage(position, img, options);
        } catch (error: unknown) {
            this.handleDrawError(error);
        }
    }

    resolveImageUrl(position: Position, imageUrl: string | { open: string; closed: string }): string {
        if (typeof imageUrl === 'string') {
            return imageUrl;
        }
        const tile = this.boardService.getTileAt(position);
        return isOpenDoor(tile) ? imageUrl.open : imageUrl.closed;
    }

    getTileImageUrl(tile: CanvasTile): string {
        if (isDoor(tile)) {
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

    private async getOrLoadImage(position: Position, imageUrl: string | DoorState): Promise<HTMLImageElement> {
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
                this.ngZone.runOutsideAngular(async () => {
                    const positions = Array.from(dirtyRegions);
                    try {
                        if (positions.length > BATCH_RENDER_THRESHOLD) {
                            const tileImageMap = await this.preloadTileImages(positions);
                            this.renderTileBatch(positions, tileImageMap);
                        } else {
                            await Promise.all(
                                positions.map(async (position) => {
                                    const tile = this.boardService.getTileAt(position);
                                    await this.updateTileView(tile);
                                }),
                            );
                        }
                    } finally {
                        this.boardService.dirtyTiles.set(new Set());
                    }
                });
            }
        });
    }

    private async preloadTileImages(positions: Position[]): Promise<Map<string, HTMLImageElement>> {
        const tileImageMap = new Map<string, HTMLImageElement>();
        const uniqueUrls = new Set<string>();

        positions.forEach((position) => {
            const tile = this.boardService.getTileAt(position);
            uniqueUrls.add(this.getTileImageUrl(tile));
        });

        await this.baseRenderer.loadUniqueImages(uniqueUrls, tileImageMap);
        return tileImageMap;
    }

    private renderTileBatch(positions: Position[], tileImageMap: Map<string, HTMLImageElement>): void {
        if (!this.baseRenderer.getContext()) return;

        positions.forEach((position) => {
            const tile = this.boardService.getTileAt(position);
            const imageUrl = this.getTileImageUrl(tile);
            const img = tileImageMap.get(imageUrl) || this.baseRenderer.getCachedImage(imageUrl);
            if (img) {
                this.baseRenderer.drawImageAtPosition(position, img);
            }
        });
    }
}
