import { AUTO_STYLE } from '@angular/animations';
import { Injectable, Injector, OnDestroy, Signal, WritableSignal, computed, effect, inject, runInInjectionContext, signal } from '@angular/core';
import { CANVAS_DIMENSION_PX, HIDDEN_STYLE_VALUE, LAYER_STACK_ORDER, STANDARD_CONTEXT_TYPE } from '@app/constants/canvas-core.constants';
import { CanvasLayers } from '@app/interfaces/canvas.interface';
import { Position } from '@app/interfaces/game.interface';
import { calculateGridIndex } from '@app/utils/grid-utils';
import { AvatarRendererService } from './avatar-renderer/avatar-renderer.service';
import { BoardStateService } from './board-state.service';
import { EdgeHighlightRendererService } from './edge-highlight-renderer.service';
import { GamePlayerService } from './game-player.service';
import { HighlightRendererService } from './highlight-renderer.service';
import { InfoRendererService } from './info-renderer.service';
import { ItemRendererService } from './item-renderer.service';
import { PathRendererService } from './path-renderer.service';
import { TileRendererService } from './tile-renderer.service';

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
    private readonly infoRenderer = inject(InfoRendererService);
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
        this.isReady = computed(() => this.isInitialized() && this.boardReady());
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
        this.tileRenderer.initializeCanvas(layers.tilesCanvas, LAYER_STACK_ORDER.tile, HIDDEN_STYLE_VALUE);
        this.itemRenderer.initializeCanvas(layers.itemsCanvas, LAYER_STACK_ORDER.item, HIDDEN_STYLE_VALUE);
        this.avatarRenderer.initializeCanvas(layers.avatarCanvas, LAYER_STACK_ORDER.avatar, HIDDEN_STYLE_VALUE);
        this.highlightRenderer.initializeCanvas(layers.highlightCanvas, LAYER_STACK_ORDER.highlight, HIDDEN_STYLE_VALUE);
        this.edgeHighlightRenderer.initializeCanvas(layers.edgeHighlightCanvas, LAYER_STACK_ORDER.edgeHighlight, HIDDEN_STYLE_VALUE);
        this.pathRenderer.initializeCanvas(layers.pathCanvas, LAYER_STACK_ORDER.path, HIDDEN_STYLE_VALUE);
        this.infoRenderer.initializeCanvas(layers.infoCanvas, LAYER_STACK_ORDER.info, AUTO_STYLE);
    }

    private initializeInteractionCanvas(interactionCanvas: HTMLCanvasElement): void {
        const interactionContext = interactionCanvas.getContext(STANDARD_CONTEXT_TYPE);
        if (!interactionContext) {
            throw new Error('Could not get canvas context');
        }
        interactionCanvas.width = CANVAS_DIMENSION_PX;
        interactionCanvas.height = CANVAS_DIMENSION_PX;
        interactionCanvas.style.zIndex = LAYER_STACK_ORDER.highlight.toString();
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
