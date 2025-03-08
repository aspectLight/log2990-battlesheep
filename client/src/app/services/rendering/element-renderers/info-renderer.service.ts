import { Injectable, NgZone, OnDestroy, inject } from '@angular/core';
import { BoardStateService } from '@app/services/core/board-engine/board-state.service';
import { GamePlayerService } from '@app/services/game/session/game-player.service';
import { SelectedTileService } from '@app/services/game/ui-control/selected-tile.service';
import {
    CELL_CENTER_OFFSET,
    CHECK_INTERVAL_MS,
    DEFAULT_INFO_RENDER_OPTIONS,
    INFO_BACKGROUND_COLOR,
    INFO_DISPLAY_TIMEOUT,
    INFO_STROKE_COLOR,
    INFO_STROKE_WIDTH,
    INFO_TEXT_COLOR,
    INFO_TEXT_FONT,
    INFO_TEXT_LABELS,
    INFO_TEXT_LINE_HEIGHT,
    INFO_TEXT_PADDING,
    InfoDisplay,
    InfoRenderOptions,
} from '@app/shared/constants/canvas-constants';
import { isOpenDoor } from '@app/shared/guards/door.guard';
import { CanvasTile } from '@app/shared/interfaces/canvas/canvas.interface';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { Player } from '@app/shared/interfaces/sprint2';
import { TileType } from '@common/enums/tile.enum';
import { Subject, Subscription } from 'rxjs';
import { BaseRenderer } from './base-renderer.service';

@Injectable({
    providedIn: 'root',
})
export class InfoRendererService implements OnDestroy {
    private readonly playerService = inject(GamePlayerService);
    private readonly selectedTileService = inject(SelectedTileService);
    private readonly ngZone = inject(NgZone);
    private readonly boardService = inject(BoardStateService);
    private readonly baseRenderer: BaseRenderer;
    private readonly options: InfoRenderOptions;

    private currentDisplay: InfoDisplay | null = null;
    private selectedPositionSubscription?: Subscription;
    private readonly cancelOperation$ = new Subject<void>();
    private readonly tileValues: Record<TileType, number> = {
        [TileType.Ice]: 0,
        [TileType.Grass]: 1,
        [TileType.Door]: 1,
        [TileType.Water]: 2,
        [TileType.Wall]: -1,
    };

    constructor(options: Partial<InfoRenderOptions> = {}) {
        this.baseRenderer = new BaseRenderer(this.boardService);
        this.options = { ...DEFAULT_INFO_RENDER_OPTIONS, ...options };
    }

    get canvas(): HTMLCanvasElement | null {
        return this.baseRenderer.canvas;
    }

    initializeCanvas(canvas: HTMLCanvasElement, zIndex: number = 0, pointerEvents: string = 'auto'): void {
        this.baseRenderer.initializeCanvas(canvas, zIndex, pointerEvents);
        this.setupSelectedTileListener();
    }

    ngOnDestroy(): void {
        this.cancelOperation$.next();
        this.cancelOperation$.complete();
        this.selectedPositionSubscription?.unsubscribe();
        this.clearCurrentDisplay();
        this.baseRenderer.destroy();
    }

    private setupSelectedTileListener(): void {
        this.selectedPositionSubscription?.unsubscribe();

        this.selectedPositionSubscription = this.ngZone.runOutsideAngular(() => {
            const checkInterval = setInterval(() => {
                const position = this.selectedTileService.getSelectedPosition()();
                if (position && this.baseRenderer.getInitializationStatus()) {
                    this.processInfoAtPosition(position);
                } else if (!position && this.currentDisplay) {
                    this.ngZone.run(() => this.clearCurrentDisplay());
                }
            }, CHECK_INTERVAL_MS);

            return new Subscription(() => {
                clearInterval(checkInterval);
            });
        });
    }

    private processInfoAtPosition(position: Position): void {
        if (!this.baseRenderer.getInitializationStatus()) return;

        this.ngZone.run(() => {
            void this.showInfoAtPosition(position);
        });
    }

    private async showInfoAtPosition(position: Position): Promise<void> {
        if (!this.baseRenderer.getInitializationStatus()) return;

        try {
            this.clearCurrentDisplay();

            const tile = this.boardService.getTileAt(position);
            const player = await this.findPlayerAtPosition(position);

            if (!tile && !player) return;

            if (this.options.clearBeforeDraw) {
                this.baseRenderer.clearCanvas();
            }

            this.drawInfo(position, tile, player);

            const displayDuration = this.options.displayDuration ?? INFO_DISPLAY_TIMEOUT;
            const timeoutId = window.setTimeout(() => {
                this.clearCurrentDisplay();
                this.selectedTileService.setSelectedPosition(null);
            }, displayDuration);

            this.currentDisplay = { position, timeoutId };
        } catch (error) {
            this.clearCurrentDisplay();
        }
    }

    private drawInfo(position: Position, tile: CanvasTile | null, player: Player | null): void {
        const context = this.baseRenderer.getContext();
        if (!context) return;

        this.setupTextStyle(context);
        const text = this.getDisplayText(tile, player);
        const { x, y } = this.calculateTextPosition(position);

        this.drawTextBackground(context, x, y, text);
        this.drawText(context, x, y, text);
    }

    private getDisplayText(tile: CanvasTile | null, player: Player | null): string {
        const parts: string[] = [];

        if (tile) {
            const tileTypeKeys = Object.keys(TileType) as (keyof typeof TileType)[];
            const tileTypeName = tileTypeKeys.find((key) => TileType[key] === tile.type) || INFO_TEXT_LABELS.unknown;
            parts.push(`${INFO_TEXT_LABELS.tile}: ${tileTypeName}`);
            parts.push(`${INFO_TEXT_LABELS.value}: ${this.getTileValue(tile)}`);
            if (isOpenDoor(tile)) {
                parts.push(INFO_TEXT_LABELS.stateOpen);
            }
        }

        if (player) {
            parts.push(`${INFO_TEXT_LABELS.player}: ${player.name}`);
        }

        return parts.join('\n');
    }

    private getTileValue(tile: CanvasTile): number {
        if (tile.type in this.tileValues) {
            return this.tileValues[tile.type];
        }
        return 0;
    }

    private calculateTextPosition(position: Position): { x: number; y: number } {
        const cellWidth = this.baseRenderer.cellSize;
        const x = (position.col + CELL_CENTER_OFFSET) * cellWidth;
        const y = (position.row + CELL_CENTER_OFFSET) * cellWidth;
        return { x, y };
    }

    private setupTextStyle(context: CanvasRenderingContext2D): void {
        context.font = INFO_TEXT_FONT;
        context.textAlign = 'center';
        context.textBaseline = 'middle';
        context.fillStyle = INFO_TEXT_COLOR;
        context.strokeStyle = INFO_STROKE_COLOR;
        context.lineWidth = INFO_STROKE_WIDTH;
    }

    private drawTextBackground(context: CanvasRenderingContext2D, x: number, y: number, text: string): void {
        const lines = text.split('\n');
        const lineHeight = INFO_TEXT_LINE_HEIGHT;
        const padding = INFO_TEXT_PADDING;
        const width =
            Math.max(
                ...lines.map((line) => {
                    return context.measureText(line).width;
                }),
            ) +
            padding * 2;
        const height = lineHeight * lines.length + padding * 2;

        context.fillStyle = INFO_BACKGROUND_COLOR;
        context.fillRect(x - width / 2, y - height / 2, width, height);
        context.strokeRect(x - width / 2, y - height / 2, width, height);
        context.fillStyle = INFO_TEXT_COLOR;
    }

    private drawText(context: CanvasRenderingContext2D, x: number, y: number, text: string): void {
        const lines = text.split('\n');
        const lineHeight = INFO_TEXT_LINE_HEIGHT;
        const startY = y - ((lines.length - 1) * lineHeight) / 2;

        lines.forEach((line, index) => {
            const lineY = startY + index * lineHeight;
            context.fillText(line, x, lineY);
        });
    }

    private async findPlayerAtPosition(position: Position): Promise<Player | null> {
        const players = this.playerService.getPlayers();
        return players.find((player) => player.position.row === position.row && player.position.col === position.col) || null;
    }

    private clearCurrentDisplay(): void {
        if (this.currentDisplay) {
            window.clearTimeout(this.currentDisplay.timeoutId);
            this.baseRenderer.clearCanvas();
            this.currentDisplay = null;
        }
    }
}
