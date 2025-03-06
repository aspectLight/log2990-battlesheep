import { Injectable, NgZone, effect, inject } from '@angular/core';
import { BoardStateService } from '@app/services/board-engine/board-state.service';
import { BaseRendererService } from '@app/services/rendering/element-renderers/base-renderer.service';
import { TILE_IMAGES_PATHS } from '@app/shared/constants/assets/images.constants';
import { BATCH_RENDER_THRESHOLD, DEFAULT_TILE_RENDER_OPTIONS, TileRenderOptions } from '@app/shared/constants/canvas-constants';
import { isDoor, isOpenDoor } from '@app/shared/guards/door.guard';
import { CanvasTile } from '@app/shared/interfaces/canvas/canvas.interface';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { DoorState, TileType } from '@common/enums/tile.enum';

@Injectable({
    providedIn: 'root',
})
export class TileRendererService extends BaseRendererService {
    private readonly ngZone = inject(NgZone);

    constructor(protected override readonly boardService: BoardStateService) {
        super(boardService);
        this.setupTileSubscriptions();
    }

    getBoardState(): BoardStateService {
        return this.boardService;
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

    private setupTileSubscriptions(): void {
        effect(() => {
            const dirtyRegions = this.boardService.dirtyRegions();
            if (dirtyRegions.size > 0) {
                this.ngZone.runOutsideAngular(async () => {
                    const positions = Array.from(dirtyRegions);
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

        await Promise.all(
            Array.from(uniqueUrls).map(async (url) => {
                if (!this.imageCache[url]) {
                    this.imageCache[url] = await this.loadImage(url);
                }
                tileImageMap.set(url, this.imageCache[url]);
            }),
        );

        return tileImageMap;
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
