import { Injectable, Injector, WritableSignal, effect, inject, runInInjectionContext, signal } from '@angular/core';
import { BoardStateService } from '@app/services/core/board-engine/board-state.service';
import { AvatarRendererService } from '@app/services/rendering/element-renderers/avatar-renderer.service';
import { HighlightRendererService } from '@app/services/rendering/element-renderers/highlight-renderer.service';
import { ItemRendererService } from '@app/services/rendering/element-renderers/item-renderer.service';
import { TileRendererService } from '@app/services/rendering/element-renderers/tile-renderer.service';
import { AUTO_STYLE, CANVAS_2D_CONTEXT, NONE_STYLE, Z_INDEX } from '@app/shared/constants/canvas-constants';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { calculateGridIndex } from '@app/shared/utils/grid-utils';

@Injectable({
    providedIn: 'root',
})
export class GameCanvasRendererService {
    private readonly tileRenderer = inject(TileRendererService);
    private readonly highlightRenderer = inject(HighlightRendererService);
    private readonly itemRenderer = inject(ItemRendererService);
    private readonly avatarRenderer = inject(AvatarRendererService);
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

    private initializeBaseCanvasLayers(tilesCanvas: HTMLCanvasElement, itemsCanvas: HTMLCanvasElement): void {
        this.tileRenderer.initializeCanvas(tilesCanvas, Z_INDEX.tile, NONE_STYLE);
        this.itemRenderer.initializeCanvas(itemsCanvas, Z_INDEX.item, NONE_STYLE);
        this.avatarRenderer.initializeCanvas(tilesCanvas, Z_INDEX.avatar, NONE_STYLE);
        this.highlightRenderer.initializeCanvas(tilesCanvas, Z_INDEX.highlight, NONE_STYLE);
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
