import { Injectable, effect, inject } from '@angular/core';

import { HIDDEN_STYLE_VALUE, RENDER_BATCH_SIZE } from '@app/constants/canvas-core.constants';
import { ITEM_BUFFER_FLUSH_INTERVAL } from '@app/constants/canvas-renderers.constants';
import { ITEM_IMAGES_PATHS } from '@app/constants/images.constants';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { CanvasItem } from '@app/interfaces/game/item.interface';
import { BatchRenderResult, BufferRenderResult, GridImageReference, RenderableItem } from '@app/interfaces/game/renderer.interface';
import { BaseRenderer } from '@app/services/base-renderer/base-renderer.service';
import { BoardStateService } from '@app/services/board-state/board-state.service';

@Injectable({
    providedIn: 'root',
})
export class ItemRendererService {
    private readonly boardService = inject(BoardStateService);
    private readonly baseRenderer: BaseRenderer;
    private readonly itemViewBuffer: Map<string, CanvasItem | null> = new Map<string, CanvasItem | null>();
    private bufferFlushTimeout: number | null = null;

    constructor() {
        this.baseRenderer = new BaseRenderer(this.boardService);
        this.setupItemSubscriptions();
    }

    get canvas(): HTMLCanvasElement | null {
        return this.baseRenderer.canvas;
    }

    initializeCanvas(canvas: HTMLCanvasElement, zIndex: number = 0, pointerEvents: string = HIDDEN_STYLE_VALUE): void {
        this.baseRenderer.initializeCanvas(canvas, zIndex, pointerEvents);
    }

    async forceBufferFlush(): Promise<void> {
        if (this.bufferFlushTimeout !== null) {
            window.clearTimeout(this.bufferFlushTimeout);
            this.bufferFlushTimeout = null;
        }
        return this.flushItemViewBuffer();
    }

    private async updateItemView(item: CanvasItem | null | undefined, position: Position): Promise<void> {
        const positionKey = `${position.row},${position.col}`;
        this.itemViewBuffer.set(positionKey, item ?? null);
        this.bufferFlushTimeout ??= window.setTimeout(async () => this.flushItemViewBuffer(), ITEM_BUFFER_FLUSH_INTERVAL);

        return Promise.resolve();
    }

    private async flushItemViewBuffer(): Promise<void> {
        this.baseRenderer.validateInitialization();
        this.bufferFlushTimeout = null;

        if (this.itemViewBuffer.size === 0) {
            return;
        }

        const bufferData = this.extractBufferData();
        this.clearEmptyPositions(bufferData.emptyPositions);
        await this.renderItems(bufferData.renderableItems);
    }

    private extractBufferData(): BufferRenderResult {
        const renderableItems: RenderableItem[] = [];
        const emptyPositions: Position[] = [];

        for (const [positionKey, item] of this.itemViewBuffer.entries()) {
            const position = this.parsePositionKey(positionKey);

            if (item === null) {
                emptyPositions.push(position);
            } else {
                renderableItems.push({
                    item,
                    imageUrl: ITEM_IMAGES_PATHS[item.type] ?? '',
                });
            }
        }

        this.itemViewBuffer.clear();
        return { renderableItems, emptyPositions };
    }

    private parsePositionKey(positionKey: string): Position {
        const [rowStr, colStr] = positionKey.split(',');
        return {
            row: parseInt(rowStr, 10),
            col: parseInt(colStr, 10),
        };
    }

    private clearEmptyPositions(positions: Position[]): void {
        for (const position of positions) {
            this.baseRenderer.clearCellAtPosition(position);
        }
    }

    private async renderItems(items: RenderableItem[]): Promise<void> {
        try {
            if (items.length > 0) {
                const imageMap = await this.preloadBufferedImages(items);
                this.renderBufferedItems(items, imageMap);
            }
        } catch {
            // Silent catch to not perturb the game loop
        }
    }

    private async preloadBufferedImages(renderableItems: RenderableItem[]): Promise<Map<string, HTMLImageElement>> {
        const uniqueUrls = new Set(renderableItems.map(({ imageUrl }) => imageUrl));
        const imageMap = new Map<string, HTMLImageElement>();

        await Promise.all(
            Array.from(uniqueUrls).map(async (url) => {
                if (!this.baseRenderer.isImageCached(url)) {
                    const img = await this.baseRenderer.loadImage(url);
                    this.baseRenderer.setCachedImage(url, img);
                }
                const cachedImage = this.baseRenderer.getCachedImage(url);
                if (cachedImage) {
                    imageMap.set(url, cachedImage);
                }
            }),
        );

        return imageMap;
    }

    private renderBufferedItems(renderableItems: RenderableItem[], imageMap: Map<string, HTMLImageElement>): void {
        renderableItems.forEach(({ item, imageUrl }) => {
            const img = imageMap.get(imageUrl) || this.baseRenderer.getCachedImage(imageUrl);
            if (img) {
                this.baseRenderer.drawImageAtPosition(item.position, img);
            }
        });
    }

    private setupItemSubscriptions(): void {
        effect(() => {
            const dirtyRegions = this.boardService.dirtyItems();
            if (dirtyRegions.size === 0) return;

            this.processItems(dirtyRegions);
        });
    }

    private async processItems(dirtyRegions: Set<Position>): Promise<void> {
        const positions = Array.from(dirtyRegions);
        try {
            if (positions.length > RENDER_BATCH_SIZE) {
                await this.batchRenderItems(positions);
            } else {
                await this.renderPositions(positions);
            }
        } finally {
            this.boardService.dirtyItems.set(new Set());
        }
    }

    private async renderPositions(positions: Position[]): Promise<void> {
        for (const position of positions) {
            const item = this.boardService.findItemAtPosition(position);
            if (item) {
                await this.updateItemView(item, position);
            } else {
                await this.updateItemView(null, position);
            }
        }
    }

    private async batchRenderItems(positions: Position[]): Promise<void> {
        if (!this.baseRenderer.getContext()) return;

        try {
            const renderResult = this.collectItemsToRender(positions);

            if (renderResult.imageReferences.length === 0 && renderResult.emptyPositions.length === 0) return;

            const itemImageMap = await this.preloadItemImages(renderResult.imageReferences);

            this.renderItemBatch(renderResult.imageReferences, renderResult.emptyPositions, itemImageMap);
        } catch {
            // silent catch to not perturb the game loop
            // During avatar transitions and game state updates, temporary rendering errors may occur
            // due to race conditions between state changes and canvas updates. These errors are expected
            // and non-critical since:
            // 1. The next render cycle will correct any visual inconsistencies
            // 2. Game logic and state remain unaffected
            // 3. Prevents error logging spam in the console
            // 4. Improves user experience by avoiding error popups for transient visual issues
            // Silently handling rendering errors during transitionss
        }
    }

    private collectItemsToRender(positions: Position[]): BatchRenderResult {
        const imageReferences: GridImageReference[] = [];
        const emptyPositions: Position[] = [];

        positions.forEach((position) => {
            const item = this.boardService.findItemAtPosition(position);

            if (item) {
                const imageUrl = ITEM_IMAGES_PATHS[item.type];
                if (imageUrl) {
                    imageReferences.push({ position, imageUrl });
                } else {
                    emptyPositions.push(position);
                }
            } else {
                emptyPositions.push(position);
            }
        });

        return { imageReferences, emptyPositions };
    }

    private async preloadItemImages(imageReferences: GridImageReference[]): Promise<Map<string, HTMLImageElement>> {
        const itemImageMap = new Map<string, HTMLImageElement>();

        if (imageReferences.length === 0) return itemImageMap;

        const uniqueUrls = new Set(imageReferences.map((item) => item.imageUrl));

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

    private renderItemBatch(imageReferences: GridImageReference[], emptyPositions: Position[], itemImageMap: Map<string, HTMLImageElement>): void {
        if (!this.baseRenderer.getContext()) return;

        emptyPositions.forEach((position) => {
            this.baseRenderer.clearCellAtPosition(position);
        });

        imageReferences.forEach(({ position, imageUrl }) => {
            const img = itemImageMap.get(imageUrl) || this.baseRenderer.getCachedImage(imageUrl);
            if (img) {
                this.baseRenderer.drawImageAtPosition(position, img);
            }
        });
    }
}
