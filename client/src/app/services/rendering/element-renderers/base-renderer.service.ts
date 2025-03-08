import { signal, WritableSignal } from '@angular/core';
import { BoardStateService } from '@app/services/core/board-engine/board-state.service';
import { CANVAS_SIZE } from '@app/shared/constants/assets/canvas.constants';
import { CANVAS_2D_CONTEXT, CellDimensions, NONE_STYLE } from '@app/shared/constants/canvas-constants';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { GameSizeConverter } from '@app/shared/utils/game-size.converter';
import { Subject } from 'rxjs';

export class BaseRenderer {
    private canvasContext: CanvasRenderingContext2D | null;
    private _canvas: HTMLCanvasElement | null;
    private imageCache: Record<string, HTMLImageElement>;
    private readonly isInitialized: WritableSignal<boolean>;
    private readonly destroy$: Subject<void>;

    constructor(private readonly boardService: BoardStateService) {
        this.destroy$ = new Subject<void>();
        this.imageCache = {};
        this._canvas = null;
        this.canvasContext = null;
        this.isInitialized = signal(false);
    }

    get canvas(): HTMLCanvasElement | null {
        return this._canvas;
    }

    get cellSize(): number {
        return CANVAS_SIZE / GameSizeConverter.toNumber(this.boardService.gameSize());
    }

    destroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
        this.clearImageCache();
    }

    getDestroySubject(): Subject<void> {
        return this.destroy$;
    }

    initializeCanvas(canvas: HTMLCanvasElement, zIndex: number = 0, pointerEvents: string = NONE_STYLE): void {
        this.setupCanvas(canvas);
        this.setupCanvasContext(canvas);
        this.configureCanvasStyle(canvas, zIndex, pointerEvents);
        this.clearCanvasAndSetInitialized();
    }

    clearCanvas(): void {
        this.validateInitialization();
        if (!this.canvasContext || !this._canvas) return;
        this.canvasContext.clearRect(0, 0, this._canvas.width, this._canvas.height);
    }

    validatePosition(position: Position): void {
        const { row, col } = position;
        const gridSize = GameSizeConverter.toNumber(this.boardService.gameSize());
        if (row < 0 || col < 0 || row >= gridSize || col >= gridSize) {
            throw new Error(`Invalid position: ${JSON.stringify(position)}`);
        }
    }

    validateInitialization(): void {
        if (!this.isInitialized()) {
            throw new Error('Canvas not initialized');
        }
    }

    async loadImage(url: string): Promise<HTMLImageElement> {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error(`Failed to load image: ${url}`));
            img.src = url;
        });
    }

    drawImageAtPosition(position: Position, image: HTMLImageElement): void {
        const dimensions = this.calculateCellDimensions(position);
        this.canvasContext?.drawImage(image, dimensions.x, dimensions.y, dimensions.width, dimensions.height);
    }

    clearCellAtPosition(position: Position): void {
        const dimensions = this.calculateCellDimensions(position);
        this.canvasContext?.clearRect(dimensions.x, dimensions.y, dimensions.width, dimensions.height);
    }

    async loadUniqueImages(urls: Set<string>, imageMap: Map<string, HTMLImageElement>): Promise<void> {
        const loadPromises = Array.from(urls).map(async (url) => {
            try {
                if (!this.isImageCached(url)) {
                    const loadedImg = await this.loadImage(url);
                    this.setCachedImage(url, loadedImg);
                }
                const cachedImg = this.getCachedImage(url);
                if (cachedImg) {
                    imageMap.set(url, cachedImg);
                }
            } catch (error) {
                throw new Error(`Failed to load image: ${url}`);
            }
        });

        await Promise.all(loadPromises);
    }

    getContext(): CanvasRenderingContext2D | null {
        return this.canvasContext;
    }

    isImageCached(url: string): boolean {
        return url in this.imageCache;
    }

    getCachedImage(url: string): HTMLImageElement | undefined {
        return this.imageCache[url];
    }

    setCachedImage(url: string, img: HTMLImageElement): void {
        this.imageCache[url] = img;
    }

    clearImageCache(): void {
        this.imageCache = {};
    }

    getInitializationStatus(): boolean {
        return this.isInitialized();
    }

    private setupCanvas(canvas: HTMLCanvasElement): void {
        this._canvas = canvas;
        this.canvasContext = null;
        this.setCanvasDimensions(canvas);
    }

    private setCanvasDimensions(canvas: HTMLCanvasElement): void {
        canvas.width = CANVAS_SIZE;
        canvas.height = CANVAS_SIZE;
    }

    private setupCanvasContext(canvas: HTMLCanvasElement): void {
        const ctx = canvas.getContext(CANVAS_2D_CONTEXT);
        if (!ctx || !(ctx instanceof CanvasRenderingContext2D)) {
            throw new Error('Failed to get canvas context');
        }
        this.canvasContext = ctx;
    }

    private configureCanvasStyle(canvas: HTMLCanvasElement, zIndex: number, pointerEvents: string): void {
        canvas.style.zIndex = zIndex.toString();
        canvas.style.pointerEvents = pointerEvents;
    }

    private clearCanvasAndSetInitialized(): void {
        if (!this.canvasContext || !this._canvas) {
            throw new Error('Canvas not properly initialized');
        }
        this.canvasContext.clearRect(0, 0, this._canvas.width, this._canvas.height);
        this.isInitialized.set(true);
    }

    private calculateCellDimensions(position: Position): CellDimensions {
        if (!this._canvas) {
            throw new Error('Canvas not initialized');
        }
        const canvasWidth = this._canvas.width;
        const canvasHeight = this._canvas.height;
        const gridSize = GameSizeConverter.toNumber(this.boardService.gameSize());
        const cellWidth = canvasWidth / gridSize;
        const cellHeight = canvasHeight / gridSize;
        const x = position.col * cellWidth;
        const y = position.row * cellHeight;
        return { x, y, width: cellWidth, height: cellHeight };
    }
}
