import { Injectable, NgZone, effect, inject } from '@angular/core';
import { BoardStateService } from '@app/services/board-engine/board-state.service';
import { BaseRendererService } from '@app/services/rendering/element-renderers/base-renderer.service';
import { ITEM_IMAGES_PATHS } from '@app/shared/constants/assets/images.constants';
import { BATCH_RENDER_THRESHOLD, DEFAULT_ITEM_RENDER_OPTIONS, ItemRenderOptions } from '@app/shared/constants/canvas-constants';
import { CanvasItem } from '@app/shared/interfaces/canvas/canvas.interface';
import { Position } from '@app/shared/interfaces/common/position.interface';

@Injectable({
    providedIn: 'root',
})
export class ItemRendererService extends BaseRendererService {
    private readonly ngZone = inject(NgZone);

    constructor(protected override readonly boardService: BoardStateService) {
        super(boardService);
        this.setupItemSubscriptions();
    }

    override initializeCanvas(canvas: HTMLCanvasElement, zIndex: number = 0, pointerEvents: string = 'auto'): void {
        super.initializeCanvas(canvas, zIndex, pointerEvents);
    }

    async updateItemView(item: CanvasItem): Promise<void> {
        this.validateInitialization();

        try {
            const imageUrl = ITEM_IMAGES_PATHS[item.type];
            if (!imageUrl) {
                throw new Error(`No image found for item type: ${item.type}`);
            }
            await this.drawImage(item.position, imageUrl);
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : String(error);
            throw new Error(`Failed to update item view: ${message}`);
        }
    }

    async drawImage(position: Position, imageUrl: string, options: ItemRenderOptions = DEFAULT_ITEM_RENDER_OPTIONS): Promise<void> {
        this.validateInitialization();

        try {
            this.validatePosition(position);

            let img = this.imageCache[imageUrl];

            if (!img) {
                img = await this.loadImage(imageUrl);
                this.imageCache[imageUrl] = img;
            }

            if (options.clearBeforeDraw) {
                this.clearCanvas();
            }

            this.drawImageAtPosition(position, img);
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : String(error);
            throw new Error(`Failed to draw image: ${message}`);
        }
    }

    private setupItemSubscriptions(): void {
        effect(() => {
            const dirtyRegions = this.boardService.dirtyRegions();
            if (dirtyRegions.size > 0) {
                this.ngZone.runOutsideAngular(async () => {
                    const positions = Array.from(dirtyRegions);
                    if (positions.length > BATCH_RENDER_THRESHOLD) {
                        await this.batchRenderItems(positions);
                    } else {
                        await Promise.all(
                            positions.map(async (position) => {
                                const item = this.boardService.findItemAtPosition(position);
                                if (item) {
                                    await this.updateItemView(item);
                                } else {
                                    this.clearCellAtPosition(position);
                                }
                            }),
                        );
                    }
                });
            }
        });
    }

    private async batchRenderItems(positions: Position[]): Promise<void> {
        if (!this.canvasContext) return;

        try {
            const { itemsWithImages, emptyPositions } = this.collectItemsToRender(positions);
            const itemImageMap = await this.preloadItemImages(itemsWithImages);
            this.renderItemBatch(itemsWithImages, emptyPositions, itemImageMap);
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : String(error);
            throw new Error(`Batch render failed: ${message}`);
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
        const uniqueUrls = new Set<string>();

        itemsWithImages.forEach(({ imageUrl }) => {
            uniqueUrls.add(imageUrl);
        });

        await Promise.all(
            Array.from(uniqueUrls).map(async (url) => {
                if (!this.imageCache[url]) {
                    this.imageCache[url] = await this.loadImage(url);
                }
                itemImageMap.set(url, this.imageCache[url]);
            }),
        );

        return itemImageMap;
    }

    private renderItemBatch(
        itemsWithImages: { position: Position; imageUrl: string }[],
        emptyPositions: Position[],
        itemImageMap: Map<string, HTMLImageElement>,
    ): void {
        if (!this.canvasContext) return;

        emptyPositions.forEach((position) => {
            this.clearCellAtPosition(position);
        });

        itemsWithImages.forEach(({ position, imageUrl }) => {
            const img = itemImageMap.get(imageUrl) || this.imageCache[imageUrl];
            if (img) {
                this.drawImageAtPosition(position, img);
            }
        });
    }
}
