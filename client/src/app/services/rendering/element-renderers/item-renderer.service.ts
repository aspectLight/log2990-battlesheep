import { Injectable, NgZone, OnDestroy } from '@angular/core';
import { BoardStateService } from '@app/services/board-engine/board-state.service';
import { BaseRendererService } from '@app/services/rendering/element-renderers/base-renderer.service';
import { ITEM_IMAGES_PATHS } from '@app/shared/constants/assets/images.constants';
import { BATCH_RENDER_THRESHOLD, DEFAULT_ITEM_RENDER_OPTIONS, ItemRenderOptions } from '@app/shared/constants/canvas-constants';
import { CanvasItem } from '@app/shared/interfaces/canvas/canvas.interface';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { Observable, Subject, Subscription, merge } from 'rxjs';
import { filter, finalize, takeUntil } from 'rxjs/operators';

@Injectable({
    providedIn: 'root',
})
export class ItemRendererService extends BaseRendererService implements OnDestroy {
    private readonly cancelOperation$ = new Subject<void>();
    private operationSubscription?: Subscription;
    private readonly dirtyPositionsBuffer = new Set<Position>();

    constructor(
        protected readonly boardService: BoardStateService,
        private readonly ngZone: NgZone,
    ) {
        super(boardService);
        this.setupItemSubscriptions();
    }

    override ngOnDestroy(): void {
        this.cancelOperation$.next();
        this.cancelOperation$.complete();

        if (this.operationSubscription) {
            this.operationSubscription.unsubscribe();
        }

        super.ngOnDestroy();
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

    async update(dirtyRegions: Set<Position>): Promise<void> {
        this.validateInitialization();

        if (!dirtyRegions.size) return;

        this.cancelOperation$.next();

        try {
            const regionsToProcess = Array.from(dirtyRegions);
            const isLargeUpdate = regionsToProcess.length > BATCH_RENDER_THRESHOLD;

            if (isLargeUpdate && this.canvasContext) {
                await this.batchRenderItems(regionsToProcess);
            } else {
                await Promise.all(
                    regionsToProcess.map(async (region) => {
                        const item = this.boardService.findItemAtPosition(region);
                        if (item) {
                            await this.updateItemView(item);
                        } else {
                            this.clearCellAtPosition(region);
                        }
                    }),
                );
            }
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : String(error);
            throw new Error(`Item update failed: ${message}`);
        }
    }

    private setupItemSubscriptions(): void {
        this.boardService
            .getDirtyItems()
            .pipe(
                takeUntil(this.destroy$),
                filter(() => this.isInitialized),
            )
            .subscribe((positions: Set<Position>) => {
                positions.forEach((position) => {
                    this.dirtyPositionsBuffer.add(position);
                });

                setTimeout(() => {
                    if (this.dirtyPositionsBuffer.size > 0) {
                        void this.update(new Set(this.dirtyPositionsBuffer));
                        this.dirtyPositionsBuffer.clear();
                    }
                }, 0);
            });
    }

    private async batchRenderItems(positions: Position[]): Promise<void> {
        if (!this.canvasContext) return;

        return new Promise<void>((resolve, reject) => {
            if (this.operationSubscription) {
                this.operationSubscription.unsubscribe();
            }

            this.ngZone.runOutsideAngular(() => {
                this.operationSubscription = this.createBatchRenderObservable(positions)
                    .pipe(
                        takeUntil(merge(this.cancelOperation$, this.destroy$)),
                        finalize(() => resolve()),
                    )
                    .subscribe({
                        error: (err) => {
                            const wrappedError = err instanceof Error ? err : new Error(String(err));
                            reject(wrappedError);
                        },
                    });
            });
        });
    }

    private createBatchRenderObservable(positions: Position[]): Observable<void> {
        return new Observable<void>((observer) => {
            try {
                const { itemsWithImages, emptyPositions } = this.collectItemsToRender(positions);
                this.preloadItemImages(itemsWithImages)
                    .then((itemImageMap) => {
                        this.renderItemBatch(itemsWithImages, emptyPositions, itemImageMap);
                        observer.next();
                        observer.complete();
                    })
                    .catch((error) => {
                        observer.error(error);
                    });
            } catch (error) {
                observer.error(error);
            }
        });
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
        const uniqueImageUrls = new Set<string>();

        itemsWithImages.forEach(({ imageUrl }) => {
            uniqueImageUrls.add(imageUrl);
        });

        await this.loadUniqueImages(uniqueImageUrls, itemImageMap);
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
