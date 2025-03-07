import { Injectable, NgZone, effect, inject } from '@angular/core';
import { BoardStateService } from '@app/services/core/board-engine/board-state.service';
import { ITEM_IMAGES_PATHS } from '@app/shared/constants/assets/images.constants';
import { BATCH_RENDER_THRESHOLD, NONE_STYLE } from '@app/shared/constants/canvas-constants';
import { CanvasItem } from '@app/shared/interfaces/canvas/canvas.interface';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { BaseRenderer } from './base-renderer.service';

@Injectable({
    providedIn: 'root',
})
export class ItemRendererService {
    private readonly ngZone = inject(NgZone);
    private readonly boardService = inject(BoardStateService);
    private readonly baseRenderer: BaseRenderer;

    constructor() {
        this.baseRenderer = new BaseRenderer(this.boardService);
        this.setupItemSubscriptions();
    }

    get canvas(): HTMLCanvasElement | null {
        return this.baseRenderer.canvas;
    }

    initializeCanvas(canvas: HTMLCanvasElement, zIndex: number = 0, pointerEvents: string = NONE_STYLE): void {
        this.baseRenderer.initializeCanvas(canvas, zIndex, pointerEvents);
    }

    async updateItemView(item: CanvasItem): Promise<void> {
        this.baseRenderer.validateInitialization();

        try {
            const imageUrl = ITEM_IMAGES_PATHS[item.type];
            if (!imageUrl) {
                throw new Error(`No image found for item type: ${item.type}`);
            }
            await this.drawImage(item.position, imageUrl);
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : JSON.stringify(error, null, 2);
            throw new Error(`Failed to update item view: ${message}`);
        }
    }

    async drawImage(position: Position, imageUrl: string): Promise<void> {
        this.baseRenderer.validateInitialization();

        try {
            this.baseRenderer.validatePosition(position);

            let img = this.baseRenderer.getCachedImage(imageUrl);

            if (!img) {
                img = await this.baseRenderer.loadImage(imageUrl);
                this.baseRenderer.setCachedImage(imageUrl, img);
            }

            this.baseRenderer.drawImageAtPosition(position, img);
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : JSON.stringify(error, null, 2);
            throw new Error(`Failed to draw image: ${message}`);
        }
    }

    private setupItemSubscriptions(): void {
        effect(
            () => {
                const dirtyRegions = this.boardService.dirtyItems();
                if (dirtyRegions.size === 0) return;

                this.ngZone.runOutsideAngular(async () => {
                    const positions = Array.from(dirtyRegions);
                    try {
                        if (positions.length > BATCH_RENDER_THRESHOLD) {
                            await this.batchRenderItems(positions);
                        } else {
                            await this.renderPositions(positions);
                        }
                    } finally {
                        this.boardService.dirtyItems.set(new Set());
                    }
                });
            },
            { allowSignalWrites: true },
        );
    }

    private async renderPositions(positions: Position[]): Promise<void> {
        for (const position of positions) {
            const item = this.boardService.findItemAtPosition(position);
            if (item) {
                await this.updateItemView(item);
            } else {
                this.baseRenderer.clearCellAtPosition(position);
            }
        }
    }

    private async batchRenderItems(positions: Position[]): Promise<void> {
        if (!this.baseRenderer.getContext()) return;

        try {
            const { itemsWithImages, emptyPositions } = this.collectItemsToRender(positions);

            if (itemsWithImages.length === 0 && emptyPositions.length === 0) return;

            const itemImageMap = await this.preloadItemImages(itemsWithImages);

            this.renderItemBatch(itemsWithImages, emptyPositions, itemImageMap);
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : JSON.stringify(error, null, 2);
            // eslint-disable-next-line no-console
            console.error(`Failed to batch render items: ${message}`);
        }
    }

    private collectItemsToRender(positions: Position[]): {
        itemsWithImages: { position: Position; imageUrl: string }[];
        emptyPositions: Position[];
    } {
        const itemsWithImages: { position: Position; imageUrl: string }[] = [];
        const emptyPositions: Position[] = [];

        positions.forEach((position) => {
            const item = this.boardService.findItemAtPosition(position);

            if (item) {
                const imageUrl = ITEM_IMAGES_PATHS[item.type];
                if (imageUrl) {
                    itemsWithImages.push({ position, imageUrl });
                }
            } else {
                emptyPositions.push(position);
            }
        });

        return { itemsWithImages, emptyPositions };
    }

    private async preloadItemImages(itemsWithImages: { position: Position; imageUrl: string }[]): Promise<Map<string, HTMLImageElement>> {
        const itemImageMap = new Map<string, HTMLImageElement>();

        if (itemsWithImages.length === 0) return itemImageMap;

        const uniqueUrls = new Set(itemsWithImages.map((item) => item.imageUrl));

        await Promise.all(
            Array.from(uniqueUrls).map(async (url) => {
                if (!this.baseRenderer.isImageCached(url)) {
                    const img = await this.baseRenderer.loadImage(url);
                    this.baseRenderer.setCachedImage(url, img);
                }
                const cachedImage = this.baseRenderer.getCachedImage(url);
                if (cachedImage) {
                    itemImageMap.set(url, cachedImage);
                }
            }),
        );

        return itemImageMap;
    }

    private renderItemBatch(
        itemsWithImages: { position: Position; imageUrl: string }[],
        emptyPositions: Position[],
        itemImageMap: Map<string, HTMLImageElement>,
    ): void {
        if (!this.baseRenderer.getContext()) return;

        emptyPositions.forEach((position) => {
            this.baseRenderer.clearCellAtPosition(position);
        });

        itemsWithImages.forEach(({ position, imageUrl }) => {
            const img = itemImageMap.get(imageUrl) || this.baseRenderer.getCachedImage(imageUrl);
            if (img) {
                this.baseRenderer.drawImageAtPosition(position, img);
            }
        });
    }
}
