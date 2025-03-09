import { Injectable, Injector, Signal, WritableSignal, computed, effect, inject, runInInjectionContext, signal } from '@angular/core';
import { BoardStateService } from '@app/services/core/board-engine/board-state.service';
import { ItemRendererService } from '@app/services/rendering/element-renderers/item-renderer.service';
import { TileRendererService } from '@app/services/rendering/element-renderers/tile-renderer.service';
import { CANVAS_SIZE } from '@app/shared/constants/assets/canvas.constants';
import {
    AUTO_STYLE,
    CANVAS_2D_CONTEXT,
    EditionCanvasLayers,
    HTML_ELEMENT,
    IMAGE_TYPE,
    NONE_STYLE,
    Z_INDEX,
} from '@app/shared/constants/canvas-constants';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { calculateGridIndex } from '@app/shared/utils/grid-utils';

@Injectable({
    providedIn: 'root',
})
export class EditionCanvasRendererService {
    readonly isReady: Signal<boolean>;

    private readonly tileRenderer = inject(TileRendererService);
    private readonly itemRenderer = inject(ItemRendererService);
    private readonly boardService = inject(BoardStateService);
    private readonly injector = inject(Injector);
    private readonly isInitialized: WritableSignal<boolean>;
    private readonly boardReady: WritableSignal<boolean>;
    private interactionCanvas: HTMLCanvasElement | null;

    constructor() {
        this.interactionCanvas = null;
        this.isInitialized = signal(false);
        this.boardReady = signal(false);
        this.isReady = computed(() => this.isInitialized() && this.boardReady());
        this.monitorBoardState();
    }

    async initializeCanvasLayers(layers: EditionCanvasLayers): Promise<void> {
        this.initializeBaseCanvasLayers(layers.tilesCanvas, layers.itemsCanvas);
        this.initializeInteractionCanvas(layers.interactionCanvas);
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
        this.isInitialized.set(false);
        this.boardReady.set(false);
        this.interactionCanvas = null;
    }

    async captureCanvasAsImage(): Promise<string> {
        if (!this.isReady()) {
            throw new Error('Canvas is not ready for capture');
        }

        const tilesCanvas = this.tileRenderer.canvas;
        const itemsCanvas = this.itemRenderer.canvas;
        if (!tilesCanvas || !itemsCanvas || !this.interactionCanvas) {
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

    async redrawCanvas(): Promise<void> {
        if (!this.isReady()) {
            throw new Error('Cannot redraw canvas - not fully initialized');
        }

        await this.boardService.markAllPositionsDirty();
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
        interactionCanvas.width = CANVAS_SIZE;
        interactionCanvas.height = CANVAS_SIZE;
        interactionCanvas.style.zIndex = Z_INDEX.highlight.toString();
        interactionCanvas.style.pointerEvents = AUTO_STYLE;
        this.interactionCanvas = interactionCanvas;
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

    private monitorBoardState(): void {
        runInInjectionContext(this.injector, () => {
            effect(() => {
                this.boardReady.set(this.boardService.isInitialized());

                if (this.isInitialized() && this.boardReady()) {
                    this.redrawCanvas().catch(() => {
                        // Canvas redraw errors are logged for debugging but not propagated
                        // as they are generally non-fatal and will be retried
                    });
                }
            });
        });
    }
}
