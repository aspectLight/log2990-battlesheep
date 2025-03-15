import { Injectable, Injector, OnDestroy, Signal, WritableSignal, computed, effect, inject, runInInjectionContext, signal } from '@angular/core';

import {
    CANVAS_DIMENSION_PX,
    DOM_ELEMENT_TYPES,
    DYNAMIC_STYLE_VALUE,
    EXPORT_IMAGE_FORMAT,
    HIDDEN_STYLE_VALUE,
    LAYER_STACK_ORDER,
    STANDARD_CONTEXT_TYPE,
} from '@app/constants/canvas-core.constants';
import { EditionCanvasLayers } from '@app/interfaces/canvas.interface';
import { Position } from '@app/interfaces/game.interface';
import { BoardStateService } from '@app/services/board-state.service';
import { calculateGridIndex } from '@app/utils/grid-utils';
import { ItemRendererService } from './rendering/element-renderers/item-renderer.service';
import { TileRendererService } from './rendering/element-renderers/tile-renderer.service';

@Injectable({
    providedIn: 'root',
})
export class EditionCanvasRendererService implements OnDestroy {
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

    ngOnDestroy(): void {
        this.cleanup();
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
        const resultCanvas = document.createElement(DOM_ELEMENT_TYPES.canvas);
        resultCanvas.width = tilesCanvas.width;
        resultCanvas.height = tilesCanvas.height;
        const ctx = resultCanvas.getContext(STANDARD_CONTEXT_TYPE);
        if (!ctx) {
            throw new Error('Could not get canvas context');
        }
        ctx.drawImage(tilesCanvas, 0, 0);
        ctx.drawImage(itemsCanvas, 0, 0);
        return resultCanvas.toDataURL(EXPORT_IMAGE_FORMAT);
    }

    async redrawCanvas(): Promise<void> {
        if (!this.isReady()) {
            throw new Error('Cannot redraw canvas - not fully initialized');
        }

        await this.boardService.markAllPositionsDirty();
    }

    private initializeBaseCanvasLayers(tilesCanvas: HTMLCanvasElement, itemsCanvas: HTMLCanvasElement): void {
        this.tileRenderer.initializeCanvas(tilesCanvas, LAYER_STACK_ORDER.tile, HIDDEN_STYLE_VALUE);
        this.itemRenderer.initializeCanvas(itemsCanvas, LAYER_STACK_ORDER.item, HIDDEN_STYLE_VALUE);
    }

    private initializeInteractionCanvas(interactionCanvas: HTMLCanvasElement): void {
        const interactionContext = interactionCanvas.getContext(STANDARD_CONTEXT_TYPE);
        if (!interactionContext) {
            throw new Error('Could not get canvas context');
        }
        interactionCanvas.width = CANVAS_DIMENSION_PX;
        interactionCanvas.height = CANVAS_DIMENSION_PX;
        interactionCanvas.style.zIndex = LAYER_STACK_ORDER.highlight.toString();
        interactionCanvas.style.pointerEvents = DYNAMIC_STYLE_VALUE;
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
                    });
                }
            });
        });
    }
}
