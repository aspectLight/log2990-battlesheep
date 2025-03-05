import { Injectable, OnDestroy } from '@angular/core';
import { BoardStateService } from '@app/services/board-engine/board-state.service';
import { CANVAS_SIZE } from '@app/shared/constants/assets/canvas.constants';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { GameSizeConverter } from '@shared/utils/game-size.converter';
import { Subject } from 'rxjs';

@Injectable()
export class BaseRendererService implements OnDestroy {
    protected canvasContext: CanvasRenderingContext2D | null = null;
    protected _canvas: HTMLCanvasElement | null = null;
    protected imageCache: Record<string, HTMLImageElement> = {};
    protected isInitialized = false;
    protected readonly destroy$ = new Subject<void>();

    constructor(protected readonly boardService: BoardStateService) {}

    get canvas(): HTMLCanvasElement | null {
        return this._canvas;
    }

    protected get cellSize(): number {
        return CANVAS_SIZE / GameSizeConverter.toNumber(this.boardService.gameSize());
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    initializeCanvas(canvas: HTMLCanvasElement, zIndex: number = 0, pointerEvents: string = 'auto'): void {
        this._canvas = canvas;
        this.canvasContext = canvas.getContext('2d');
        canvas.width = CANVAS_SIZE;
        canvas.height = CANVAS_SIZE;

        if (zIndex !== 0) {
            canvas.style.position = 'absolute';
            canvas.style.left = '0';
            canvas.style.top = '0';
            canvas.style.zIndex = zIndex.toString();
            canvas.style.pointerEvents = pointerEvents;
        }

        this.isInitialized = true;
    }

    getGridIndex(x: number, y: number): Position {
        this.validateInitialization();

        const gridSize = GameSizeConverter.toNumber(this.boardService.gameSize());
        const col = Math.min(Math.floor(x / this.cellSize), gridSize - 1);
        const row = Math.min(Math.floor(y / this.cellSize), gridSize - 1);
        return { col, row };
    }

    clearCanvas(): void {
        if (this.canvasContext && this._canvas) {
            this.canvasContext.clearRect(0, 0, this._canvas.width, this._canvas.height);
        }
    }

    protected validatePosition(position: Position): void {
        const gridSize = GameSizeConverter.toNumber(this.boardService.gameSize());
        if (position.row < 0 || position.col < 0 || position.row >= gridSize || position.col >= gridSize) {
            throw new Error(`Invalid position: (${position.row}, ${position.col}). ` + `Must be within grid size: ${gridSize}`);
        }
    }

    protected validateInitialization(): void {
        if (!this.isInitialized) {
            throw new Error('Renderer not initialized. Call initializeCanvas() first.');
        }
    }

    protected async loadImage(imageUrl: string): Promise<HTMLImageElement> {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error(`Failed to load image: ${imageUrl}`));
            img.src = imageUrl;
        });
    }

    protected drawImageAtPosition(position: Position, img: HTMLImageElement): void {
        if (!this.canvasContext) return;

        const x = position.col * this.cellSize;
        const y = position.row * this.cellSize;
        this.canvasContext.drawImage(img, x, y, this.cellSize, this.cellSize);
    }

    protected async loadUniqueImages(uniqueImageUrls: Set<string>, imageMap: Map<string, HTMLImageElement>): Promise<void> {
        const imagePromises: Promise<void>[] = [];

        uniqueImageUrls.forEach((imageUrl) => {
            if (!this.imageCache[imageUrl]) {
                imagePromises.push(
                    this.loadImage(imageUrl).then((img) => {
                        this.imageCache[imageUrl] = img;
                        imageMap.set(imageUrl, img);
                    }),
                );
            } else {
                imageMap.set(imageUrl, this.imageCache[imageUrl]);
            }
        });

        await Promise.all(imagePromises);
    }
}
