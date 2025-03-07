import { Injectable, Injector, WritableSignal, effect, inject, runInInjectionContext, signal } from '@angular/core';
import { BoardStateService } from '@app/services/core/board-engine/board-state.service';
import { ItemRendererService } from '@app/services/rendering/element-renderers/item-renderer.service';
import { TileRendererService } from '@app/services/rendering/element-renderers/tile-renderer.service';
import { AUTO_STYLE, CANVAS_2D_CONTEXT, HTML_ELEMENT, IMAGE_TYPE, NONE_STYLE, Z_INDEX } from '@app/shared/constants/canvas-constants';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { calculateGridIndex } from '@app/shared/utils/grid-utils';

@Injectable({
    providedIn: 'root',
})
export class EditionCanvasRendererService {
    private readonly tileRenderer = inject(TileRendererService);
    private readonly itemRenderer = inject(ItemRendererService);
    private readonly boardService = inject(BoardStateService);
    private readonly injector = inject(Injector);
    private readonly isInitialized: WritableSignal<boolean>;
    private interactionCanvas: HTMLCanvasElement | null;

    constructor() {
        this.interactionCanvas = null;
        this.isInitialized = signal(false);
    }

    async initializeCanvasLayers(
        tilesCanvas: HTMLCanvasElement,
        itemsCanvas: HTMLCanvasElement,
        interactionCanvas: HTMLCanvasElement,
    ): Promise<void> {
        this.initializeBaseCanvasLayers(tilesCanvas, itemsCanvas);
        this.initializeInteractionCanvas(interactionCanvas);
        await this.handleInitializationComplete();
        this.isInitialized.set(true);
    }

    getGridIndex(x: number, y: number): Position {
        if (!this.interactionCanvas) {
            throw new Error('Canvas not initialized');
        }
        return calculateGridIndex(x, y, this.interactionCanvas, this.boardService.gameSize());
    }

    cleanup(): void {
        this.validateInitialization();
        this.interactionCanvas = null;
        this.isInitialized.set(false);
    }

    async captureCanvasAsImage(): Promise<string> {
        this.validateInitialization();

        const tilesCanvas = this.tileRenderer.canvas;
        const itemsCanvas = this.itemRenderer.canvas;

        if (!tilesCanvas || !itemsCanvas) {
            throw new Error('Canvases not initialized');
        }

        const resultCanvas = document.createElement(HTML_ELEMENT.canvas);
        resultCanvas.width = tilesCanvas.width;
        resultCanvas.height = tilesCanvas.height;

        const ctx = resultCanvas.getContext(CANVAS_2D_CONTEXT);
        if (!ctx) {
            throw new Error('Could not get canvas context');
        }

        ctx.drawImage(tilesCanvas, 0, 0);
        ctx.drawImage(itemsCanvas, 0, 0);

        return resultCanvas.toDataURL(IMAGE_TYPE);
    }

    private initializeBaseCanvasLayers(tilesCanvas: HTMLCanvasElement, itemsCanvas: HTMLCanvasElement): void {
        this.tileRenderer.initializeCanvas(tilesCanvas, Z_INDEX.tile, NONE_STYLE);
        this.itemRenderer.initializeCanvas(itemsCanvas, Z_INDEX.item, NONE_STYLE);
    }

    private initializeInteractionCanvas(interactionCanvas: HTMLCanvasElement): void {
        const interactionContext = interactionCanvas.getContext(CANVAS_2D_CONTEXT);
        if (!interactionContext) {
            throw new Error('Could not get canvas context');
        }
        interactionCanvas.width = 500;
        interactionCanvas.height = 500;
        interactionCanvas.style.zIndex = Z_INDEX.highlight.toString();
        interactionCanvas.style.pointerEvents = AUTO_STYLE;
        this.interactionCanvas = interactionCanvas;
    }

    private validateInitialization(): void {
        if (!this.isInitialized()) {
            throw new Error('Canvas has not been initialized');
        }
    }

    private async handleInitializationComplete(): Promise<void> {
        return new Promise<void>((resolve) => {
            runInInjectionContext(this.injector, () => {
                const effectRef = effect(() => {
                    const boardState = this.tileRenderer.getBoardState();
                    if (boardState) {
                        boardState.markAllPositionsDirty();
                        effectRef.destroy();
                        resolve();
                    }
                });
            });
        });
    }
}
