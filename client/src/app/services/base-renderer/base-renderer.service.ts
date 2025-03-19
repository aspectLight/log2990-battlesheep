import { signal, WritableSignal } from '@angular/core';
import { CANVAS_DIMENSION_PX, HIDDEN_STYLE_VALUE, STANDARD_CONTEXT_TYPE } from '@app/constants/canvas-core.constants';
import { CellDimensions } from '@app/interfaces/canvas.interface';
import { Position } from '@app/interfaces/game.interface';
import { BoardStateService } from '@app/services/board-state/board-state.service';

import { GameSizeConverter } from '@app/utils/game-size.converter';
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
        return this.calculateCellSize();
    }

    destroy(): void {
        this.notifyDestroy();
        this.clearImageCache();
    }

    getDestroySubject(): Subject<void> {
        return this.destroy$;
    }

    initializeCanvas(canvas: HTMLCanvasElement, zIndex: number = 0, pointerEvents: string = HIDDEN_STYLE_VALUE): void {
        this.setupCanvas(canvas);
        this.setupCanvasContext(canvas);
        this.configureCanvasStyle(canvas, zIndex, pointerEvents);
        this.clearCanvasAndSetInitialized();
    }

    clearCanvas(): void {
        if (!this.isCanvasContextValid()) return;
        this.clearEntireCanvas();
    }

    validatePosition(position: Position): void {
        const { row, col } = position;
        const gridSize = this.getGridSize();

        if (this.isPositionOutOfBounds(row, col, gridSize)) {
            this.throwInvalidPositionError(position);
        }
    }

    validateInitialization(): void {
        if (!this.isInitialized()) {
            throw new Error('Canvas not initialized');
        }
    }

    async loadImage(url: string): Promise<HTMLImageElement> {
        return this.createImageLoadPromise(url);
    }

    drawImageAtPosition(position: Position, image: HTMLImageElement): void {
        const dimensions = this.calculateCellDimensions(position);
        this.drawImageWithDimensions(image, dimensions);
    }

    clearCellAtPosition(position: Position): void {
        const dimensions = this.calculateCellDimensions(position);
        this.clearRectangle(dimensions);
    }

    async loadUniqueImages(urls: Set<string>, imageMap: Map<string, HTMLImageElement>): Promise<void> {
        const loadPromises = this.createLoadPromisesForUrls(urls, imageMap);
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

    private calculateCellSize(): number {
        return CANVAS_DIMENSION_PX / this.getGridSize();
    }

    private getGridSize(): number {
        return GameSizeConverter.toNumber(this.boardService.gameSize());
    }

    private isPositionOutOfBounds(row: number, col: number, gridSize: number): boolean {
        return row < 0 || col < 0 || row >= gridSize || col >= gridSize;
    }

    private throwInvalidPositionError(position: Position): void {
        throw new Error(`Invalid position: ${JSON.stringify(position)}`);
    }

    private notifyDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    private async createImageLoadPromise(url: string): Promise<HTMLImageElement> {
        return new Promise((resolve, reject) => {
            const img = new Image();
            img.onload = () => resolve(img);
            img.onerror = () => reject(new Error(`Failed to load image: ${url}`));
            img.src = url;
        });
    }

    private createLoadPromisesForUrls(urls: Set<string>, imageMap: Map<string, HTMLImageElement>): Promise<void>[] {
        return Array.from(urls).map(async (url) => {
            try {
                await this.processImageUrl(url, imageMap);
            } catch (error) {
                throw new Error(`Failed to load image: ${url}`);
            }
        });
    }

    private async processImageUrl(url: string, imageMap: Map<string, HTMLImageElement>): Promise<void> {
        if (!this.isImageCached(url)) {
            await this.cacheImageFromUrl(url);
        }
        this.addCachedImageToMap(url, imageMap);
    }

    private async cacheImageFromUrl(url: string): Promise<void> {
        const loadedImg = await this.loadImage(url);
        this.setCachedImage(url, loadedImg);
    }

    private addCachedImageToMap(url: string, imageMap: Map<string, HTMLImageElement>): void {
        const cachedImg = this.getCachedImage(url);
        if (cachedImg) {
            imageMap.set(url, cachedImg);
        }
    }

    private isCanvasContextValid(): boolean {
        return !!this.canvasContext && !!this._canvas;
    }

    private clearEntireCanvas(): void {
        if (!this._canvas) return;
        this.canvasContext?.clearRect(0, 0, this._canvas.width, this._canvas.height);
    }

    private clearRectangle(dimensions: CellDimensions): void {
        this.canvasContext?.clearRect(dimensions.x, dimensions.y, dimensions.width, dimensions.height);
    }

    private drawImageWithDimensions(image: HTMLImageElement, dimensions: CellDimensions): void {
        this.canvasContext?.drawImage(image, dimensions.x, dimensions.y, dimensions.width, dimensions.height);
    }

    private setupCanvas(canvas: HTMLCanvasElement): void {
        this._canvas = canvas;
        this.canvasContext = null;
        this.setCanvasDimensions(canvas);
    }

    private setCanvasDimensions(canvas: HTMLCanvasElement): void {
        canvas.width = CANVAS_DIMENSION_PX;
        canvas.height = CANVAS_DIMENSION_PX;
    }

    private setupCanvasContext(canvas: HTMLCanvasElement): void {
        const ctx = this.getCanvasContext(canvas);
        this.validateCanvasContext(ctx);
        this.canvasContext = ctx;
    }

    private getCanvasContext(canvas: HTMLCanvasElement): CanvasRenderingContext2D | null {
        return canvas.getContext(STANDARD_CONTEXT_TYPE);
    }

    private validateCanvasContext(ctx: CanvasRenderingContext2D | null): void {
        if (!ctx || !(ctx instanceof CanvasRenderingContext2D)) {
            throw new Error('Failed to get canvas context');
        }
    }

    private configureCanvasStyle(canvas: HTMLCanvasElement, zIndex: number, pointerEvents: string): void {
        this.setCanvasZIndex(canvas, zIndex);
        this.setCanvasPointerEvents(canvas, pointerEvents);
    }

    private setCanvasZIndex(canvas: HTMLCanvasElement, zIndex: number): void {
        canvas.style.zIndex = zIndex.toString();
    }

    private setCanvasPointerEvents(canvas: HTMLCanvasElement, pointerEvents: string): void {
        canvas.style.pointerEvents = pointerEvents;
    }

    private clearCanvasAndSetInitialized(): void {
        this.validateCanvasInitialization();
        this.clearEntireCanvas();
        this.setInitializedFlag();
    }

    private validateCanvasInitialization(): void {
        if (!this.canvasContext || !this._canvas) {
            throw new Error('Canvas not properly initialized');
        }
    }

    private setInitializedFlag(): void {
        this.isInitialized.set(true);
    }

    private calculateCellDimensions(position: Position): CellDimensions {
        this.validateCanvasExists();

        const { width, height } = this.getCanvasDimensions();
        const gridSize = this.getGridSize();

        const cellWidth = this.calculateDimension(width, gridSize);
        const cellHeight = this.calculateDimension(height, gridSize);

        const x = this.calculateCoordinate(position.col, cellWidth);
        const y = this.calculateCoordinate(position.row, cellHeight);

        return { x, y, width: cellWidth, height: cellHeight };
    }

    private validateCanvasExists(): void {
        if (!this._canvas) {
            throw new Error('Canvas not initialized');
        }
    }

    private getCanvasDimensions(): { width: number; height: number } {
        if (!this._canvas) {
            throw new Error('Canvas not initialized');
        }
        return {
            width: this._canvas.width,
            height: this._canvas.height,
        };
    }

    private calculateDimension(canvasDimension: number, gridSize: number): number {
        return canvasDimension / gridSize;
    }

    private calculateCoordinate(index: number, cellDimension: number): number {
        return index * cellDimension;
    }
}
