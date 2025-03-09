import { Injectable, Injector, Signal, WritableSignal, computed, effect, inject, runInInjectionContext, signal } from '@angular/core';
import { BoardStateService } from '@app/services/core/board-engine/board-state.service';
import { AvatarRendererService } from '@app/services/rendering/element-renderers/avatar-renderer.service';
import { HighlightRendererService } from '@app/services/rendering/element-renderers/highlight-renderer.service';
import { InfoRendererService } from '@app/services/rendering/element-renderers/info-renderer.service';
import { ItemRendererService } from '@app/services/rendering/element-renderers/item-renderer.service';
import { PathRendererService } from '@app/services/rendering/element-renderers/path-renderer.service';
import { TileRendererService } from '@app/services/rendering/element-renderers/tile-renderer.service';
import { CANVAS_SIZE } from '@app/shared/constants/assets/canvas.constants';
import { AUTO_STYLE, CANVAS_2D_CONTEXT, NONE_STYLE, Z_INDEX } from '@app/shared/constants/canvas-constants';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { calculateGridIndex } from '@app/shared/utils/grid-utils';

/**
 * Interface for canvas layer elements used in game rendering.
 * This follows the RO-RO (Request Object - Response Object) pattern
 * to reduce the number of method parameters.
 */
export interface CanvasLayers {
    tilesCanvas: HTMLCanvasElement;
    itemsCanvas: HTMLCanvasElement;
    highlightCanvas: HTMLCanvasElement;
    infoCanvas: HTMLCanvasElement;
    pathCanvas: HTMLCanvasElement;
    avatarCanvas: HTMLCanvasElement;
    interactionCanvas: HTMLCanvasElement;
}

@Injectable({
    providedIn: 'root',
})
export class GameCanvasRendererService {
    readonly isReady: Signal<boolean>;

    private readonly tileRenderer = inject(TileRendererService);
    private readonly highlightRenderer = inject(HighlightRendererService);
    private readonly itemRenderer = inject(ItemRendererService);
    private readonly avatarRenderer = inject(AvatarRendererService);
    private readonly pathRenderer = inject(PathRendererService);
    private readonly infoRenderer = inject(InfoRendererService);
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

    /**
     * Initializes all canvas layers for game rendering.
     * @param layers The canvas layer elements to initialize
     * @returns A promise that resolves when initialization is complete
     */
    async initializeCanvasLayers(layers: CanvasLayers): Promise<void> {
        this.initializeBaseCanvasLayers(layers);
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
        this.validateInitialization();
        this.interactionCanvas = null;
        this.isInitialized.set(false);
    }

    async redrawCanvas(): Promise<void> {
        if (!this.isReady()) {
            throw new Error('Cannot redraw canvas - not fully initialized');
        }

        await this.boardService.markAllPositionsDirty();
    }

    private initializeBaseCanvasLayers(layers: CanvasLayers): void {
        this.tileRenderer.initializeCanvas(layers.tilesCanvas, Z_INDEX.tile, NONE_STYLE);
        this.itemRenderer.initializeCanvas(layers.itemsCanvas, Z_INDEX.item, NONE_STYLE);
        this.avatarRenderer.initializeCanvas(layers.avatarCanvas, Z_INDEX.avatar, NONE_STYLE);
        this.highlightRenderer.initializeCanvas(layers.highlightCanvas, Z_INDEX.highlight, NONE_STYLE);
        this.pathRenderer.initializeCanvas(layers.pathCanvas, Z_INDEX.path, NONE_STYLE);
        this.infoRenderer.initializeCanvas(layers.infoCanvas, Z_INDEX.info, AUTO_STYLE);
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

    private validateInitialization(): void {
        if (!this.isInitialized()) {
            throw new Error('Canvas has not been initialized');
        }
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
