import { Injectable } from '@angular/core';
import { BoardService } from '@app/services/board-service';
import { ITEM_IMAGES, TILE_IMAGES } from '@app/shared/constants/assets/edition-page.constants';
import { CANVAS_SIZE } from '@shared/constants/canvas.constants';
import { DoorState, TileType } from '@shared/enums/tile.enum';
import { CanvasItem, CanvasTile } from '@shared/interfaces/canvas.interface';
import { Position } from '@shared/interfaces/position.interface';
import { GameSizeConverter } from '@shared/utils/game-size.converter';

@Injectable({
    providedIn: 'root',
})
export class CanvasRendererService {
    private canvasContext: CanvasRenderingContext2D | null = null;
    private imageCache: Record<string, HTMLImageElement> = {};
    private isInitialized = false;

    constructor(private readonly boardService: BoardService) {
        this.boardService.addObserver(this);
    }

    private get cellSize(): number {
        return CANVAS_SIZE / GameSizeConverter.toNumber(this.boardService.gameSize());
    }

    initializeAfterView(canvasRef: HTMLCanvasElement): void {
        this.canvasContext = canvasRef.getContext('2d');
        canvasRef.width = CANVAS_SIZE;
        canvasRef.height = CANVAS_SIZE;
        this.isInitialized = true;
    }

    getGridIndex(x: number, y: number): Position {
        this.validateInitialization();

        const gridSize = GameSizeConverter.toNumber(this.boardService.gameSize());
        const col = Math.min(Math.floor(x / this.cellSize), gridSize - 1);
        const row = Math.min(Math.floor(y / this.cellSize), gridSize - 1);
        return { col, row };
    }

    async drawImage(position: Position, imageUrl: string | { open: string; closed: string }): Promise<void> {
        this.validateInitialization();

        try {
            this.validatePosition(position);

            const x = position.col * this.cellSize;
            const y = position.row * this.cellSize;

            const actualImageUrl = this.resolveImageUrl(position, imageUrl);
            let img = this.imageCache[actualImageUrl];

            if (!img) {
                img = await this.loadImage(actualImageUrl);
                this.imageCache[actualImageUrl] = img;
            }

            if (!this.canvasContext) {
                throw new Error('Canvas context is null');
            }
            this.canvasContext.drawImage(img, x, y, this.cellSize, this.cellSize);
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : 'Unknown error';
            throw new Error(`Failed to draw image: ${message}`);
        }
    }

    async update(dirtyRegions: Set<Position>): Promise<void> {
        this.validateInitialization();

        if (!dirtyRegions.size) return;

        try {
            const regionsToProcess = Array.from(dirtyRegions);

            // Process tiles first
            await Promise.all(
                regionsToProcess.map(async (region) => {
                    const tile = this.boardService.getTileAt(region);
                    await this.updateTileView(tile);
                }),
            );

            // Then process items to ensure they render on top
            await Promise.all(
                regionsToProcess.map(async (region) => {
                    const item = this.boardService.findItemAtPosition(region);
                    if (item) {
                        await this.updateItemView(item);
                    }
                }),
            );
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : 'Unknown error';
            throw new Error(`Update failed: ${message}`);
        }
    }

    async updateItemView(item: CanvasItem): Promise<void> {
        this.validateInitialization();

        try {
            const imageUrl = ITEM_IMAGES[item.type];
            if (!imageUrl) {
                throw new Error(`No image found for item type: ${item.type}`);
            }
            await this.drawImage(item.position, imageUrl);
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : 'Unknown error';
            throw new Error(`Failed to update item view: ${message}`);
        }
    }

    async updateTileView(tile: CanvasTile): Promise<void> {
        this.validateInitialization();

        try {
            let imageUrl: string;
            if (tile.type === TileType.Door && 'doorState' in tile) {
                const doorImages = TILE_IMAGES[TileType.Door] as {
                    open: string;
                    closed: string;
                };
                imageUrl = tile.doorState === DoorState.Open ? doorImages.open : doorImages.closed;
            } else {
                imageUrl = TILE_IMAGES[tile.type] as string;
            }

            if (!imageUrl) {
                throw new Error(`No image found for tile type: ${tile.type}`);
            }

            await this.drawImage(tile.position, imageUrl);
        } catch (error: unknown) {
            const message = error instanceof Error ? error.message : 'Unknown error';
            throw new Error(`Failed to update tile view: ${message}`);
        }
    }

    private resolveImageUrl(position: Position, imageUrl: string | { open: string; closed: string }): string {
        if (typeof imageUrl === 'string') {
            return imageUrl;
        }
        const tile = this.boardService.getTileAt(position);
        return tile.type === TileType.Door && 'doorState' in tile && tile.doorState === DoorState.Open ? imageUrl.open : imageUrl.closed;
    }

    private validatePosition(position: Position): void {
        const gridSize = GameSizeConverter.toNumber(this.boardService.gameSize());
        if (position.row < 0 || position.col < 0 || position.row >= gridSize || position.col >= gridSize) {
            throw new Error(`Invalid position: (${position.row}, ${position.col}). ` + `Must be within grid size: ${gridSize}`);
        }
    }

    private validateInitialization(): void {
        if (!this.isInitialized) {
            throw new Error('CanvasRenderer not initialized. Call init() first.');
        }
    }

    private async loadImage(imageUrl: string): Promise<HTMLImageElement> {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error(`Failed to load image: ${imageUrl}`));
            img.src = imageUrl;
        });
    }
}
