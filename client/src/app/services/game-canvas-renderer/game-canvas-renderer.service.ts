import { Injectable, Injector, OnDestroy, Signal, WritableSignal, computed, effect, inject, runInInjectionContext, signal } from '@angular/core';
import {
    CANVAS_DIMENSION_PX,
    DYNAMIC_STYLE_VALUE,
    HIDDEN_STYLE_VALUE,
    LAYER_STACK_ORDER,
    STANDARD_CONTEXT_TYPE,
} from '@app/constants/canvas-core.constants';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { CanvasLayers } from '@app/interfaces/ui/canvas.interface';
import { AvatarRendererService } from '@app/services/avatar-renderer/avatar-renderer.service';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { EdgeHighlightRendererService } from '@app/services/edge-highlight-renderer/edge-highlight-renderer.service';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { HighlightRendererService } from '@app/services/highlight-renderer/highlight-renderer.service';
import { ItemRendererService } from '@app/services/item-renderer/item-renderer.service';
import { PathRendererService } from '@app/services/path-renderer/path-renderer.service';
import { TileRendererService } from '@app/services/tile-renderer/tile-renderer.service';
import { calculateGridIndex } from '@app/utils/grid-utils';

@Injectable({
    providedIn: 'root',
})
export class GameCanvasRendererService implements OnDestroy {
    readonly isReady: Signal<boolean>;

    private readonly tileRenderer = inject(TileRendererService);
    private readonly itemRenderer = inject(ItemRendererService);
    private readonly avatarRenderer = inject(AvatarRendererService);
    private readonly highlightRenderer = inject(HighlightRendererService);
    private readonly edgeHighlightRenderer = inject(EdgeHighlightRendererService);
    private readonly pathRenderer = inject(PathRendererService);
    private readonly playerService = inject(GamePlayerService);
    private readonly boardService = inject(BoardStateService);
    private readonly injector = inject(Injector);
    private readonly isInitialized: WritableSignal<boolean>;
    private readonly boardReady: WritableSignal<boolean>;
    private interactionCanvas: HTMLCanvasElement | null;

    constructor() {
        this.interactionCanvas = null;
        this.isInitialized = signal(false);
        this.boardReady = signal(false);
        this.isReady = computed(() => this.isInitialized() && this.boardReady() && this.tileRenderer.isReady());
        this.monitorBoardState();
    }

    ngOnDestroy(): void {
        this.cleanup();
    }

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

    async redrawCanvas(): Promise<void> {
        if (!this.isReady()) {
            throw new Error('Cannot redraw canvas - not fully initialized');
        }

        await this.boardService.markAllPositionsDirty();
    }

    private cleanup(): void {
        this.validateInitialization();
        this.interactionCanvas = null;
        this.isInitialized.set(false);
    }

    private initializeBaseCanvasLayers(layers: CanvasLayers): void {
        this.tileRenderer.initializeCanvas(layers.tilesCanvas, LAYER_STACK_ORDER.tile, HIDDEN_STYLE_VALUE);
        this.itemRenderer.initializeCanvas(layers.itemsCanvas, LAYER_STACK_ORDER.item, HIDDEN_STYLE_VALUE);
        this.avatarRenderer.initializeCanvas(layers.avatarCanvas, LAYER_STACK_ORDER.avatar, HIDDEN_STYLE_VALUE);
        this.highlightRenderer.initializeCanvas(layers.highlightCanvas, LAYER_STACK_ORDER.highlight, HIDDEN_STYLE_VALUE);
        this.edgeHighlightRenderer.initializeCanvas(layers.edgeHighlightCanvas, LAYER_STACK_ORDER.edgeHighlight, HIDDEN_STYLE_VALUE);
        this.pathRenderer.initializeCanvas(layers.pathCanvas, LAYER_STACK_ORDER.path, HIDDEN_STYLE_VALUE);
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
                    this.redrawCanvas();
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
                        this.playerService.markAllPlayerPositionsDirty();
                        effectRef.destroy();
                        resolve();
                    }
                });
            });
        });
    }
}
