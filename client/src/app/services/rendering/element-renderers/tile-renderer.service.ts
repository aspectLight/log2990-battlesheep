import { Injectable, NgZone, OnDestroy, inject } from '@angular/core';
import { BoardStateService } from '@app/services/board-engine/board-state.service';
import { BaseRendererService } from '@app/services/rendering/element-renderers/base-renderer.service';
import { TILE_IMAGES_PATHS } from '@app/shared/constants/assets/images.constants';
import { BATCH_RENDER_THRESHOLD, DEFAULT_TILE_RENDER_OPTIONS, TileRenderOptions } from '@app/shared/constants/canvas-constants';
import { isDoor, isOpenDoor } from '@app/shared/guards/door.guard';
import { CanvasTile } from '@app/shared/interfaces/canvas/canvas.interface';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { Observable, Subject, Subscription, merge } from 'rxjs';
import { filter, finalize, takeUntil } from 'rxjs/operators';

@Injectable({
    providedIn: 'root',
})
export class TileRendererService extends BaseRendererService implements OnDestroy {
    protected readonly destroy$ = new Subject<void>();
    protected readonly dirtyPositionsBuffer = new Set<Position>();
    private readonly ngZone = inject(NgZone);
    private readonly cancelOperation$ = new Subject<void>();
    private operationSubscription?: Subscription;

    constructor(protected override readonly boardService: BoardStateService) {
        super(boardService);
        this.setupTileSubscriptions();
    }

    getBoardState(): BoardStateService {
        return this.boardService;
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

    async updateTileView(tile: CanvasTile): Promise<void> {
        this.validateInitialization();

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
            const message = error instanceof Error ? error.message : String(error);
            throw new Error(`Failed to update tile view: ${message}`);
        }
    }

    async drawImage(position: Position, imageUrl: string | DoorState, options: TileRenderOptions = DEFAULT_TILE_RENDER_OPTIONS): Promise<void> {
        this.validateInitialization();

        try {
            this.validatePosition(position);

            const actualImageUrl = this.resolveImageUrl(position, imageUrl);
            let img = this.imageCache[actualImageUrl];

            if (!img) {
                img = await this.loadImage(actualImageUrl);
                this.imageCache[actualImageUrl] = img;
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
                await this.batchRenderTiles(regionsToProcess);
            } else {
                await Promise.all(
                    regionsToProcess.map(async (region) => {
                        const tile = this.boardService.getTileAt(region);
                        await this.updateTileView(tile);
                    }),
                );
            }
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : String(error);
            throw new Error(`Tile update failed: ${message}`);
        }
    }

    private setupTileSubscriptions(): void {
        this.boardService
            .getDirtyTiles()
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

    private resolveImageUrl(position: Position, imageUrl: string | { open: string; closed: string }): string {
        if (typeof imageUrl === 'string') {
            return imageUrl;
        }
        const tile = this.boardService.getTileAt(position);
        return isOpenDoor(tile) ? imageUrl.open : imageUrl.closed;
    }

    private async batchRenderTiles(positions: Position[]): Promise<void> {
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
            this.preloadTileImages(positions)
                .then((tileImageMap) => {
                    this.renderTileBatch(positions, tileImageMap);
                    observer.next();
                    observer.complete();
                })
                .catch((error) => {
                    observer.error(error);
                });
        });
    }

    private async preloadTileImages(positions: Position[]): Promise<Map<string, HTMLImageElement>> {
        const tileImageMap = new Map<string, HTMLImageElement>();
        const uniqueTileTypes = this.collectUniqueTileImageUrls(positions);
        await this.loadUniqueImages(uniqueTileTypes, tileImageMap);
        return tileImageMap;
    }

    private collectUniqueTileImageUrls(positions: Position[]): Set<string> {
        const uniqueTileTypes = new Set<string>();

        positions.forEach((position) => {
            const tile = this.boardService.getTileAt(position);
            const imageUrl = this.getTileImageUrl(tile);
            uniqueTileTypes.add(imageUrl);
        });

        return uniqueTileTypes;
    }

    private getTileImageUrl(tile: CanvasTile): string {
        if (isDoor(tile)) {
            const doorImages = TILE_IMAGES_PATHS[TileType.Door] as {
                open: string;
                closed: string;
            };
            return tile.doorState === DoorState.Open ? doorImages.open : doorImages.closed;
        }
        return TILE_IMAGES_PATHS[tile.type] as string;
    }

    private renderTileBatch(positions: Position[], tileImageMap: Map<string, HTMLImageElement>): void {
        if (!this.canvasContext) return;

        positions.forEach((position) => {
            const tile = this.boardService.getTileAt(position);
            const imageUrl = this.getTileImageUrl(tile);

            const img = tileImageMap.get(imageUrl) || this.imageCache[imageUrl];
            if (img) {
                this.drawImageAtPosition(position, img);
            }
        });
    }
}
