import { Injectable, NgZone, OnDestroy, inject } from '@angular/core';

import { HIDDEN_STYLE_VALUE } from '@app/constants/canvas-core.constants';
import {
    DEFAULT_TILE_VALUES,
    GRID_CELL_CENTER,
    INFO_BACKGROUND_WIDTH_FACTOR,
    INFO_FONT_SIZE,
    INFO_STROKE_WIDTH,
    INFO_TEXT_LABELS,
    INFO_TEXT_WIDTH_FACTOR,
    InfoDisplay,
    SELECTION_CHECK_INTERVAL_MS,
    TEXT_HORIZONTAL_ALIGN,
    TEXT_PADDING_FACTOR,
    TEXT_VERTICAL_ALIGN,
    TILE_EFFECT_DESCRIPTIONS,
    TOOLTIP_BGB_COLOR,
    TOOLTIP_DISPLAY_DURATION,
    TOOLTIP_LINE_SPACING,
    TOOLTIP_OUTLINE_COLOR,
    TOOLTIP_PADDING,
    TOOLTIP_TEXT_COLOR,
} from '@app/constants/canvas-renderers.constants';
import { CanvasTile, TileValueMap } from '@app/interfaces/canvas.interface';
import { Position } from '@app/interfaces/game.interface';
import { Player } from '@app/interfaces/player.interface';
import { BoardStateService } from '@app/services/board-state.service';
import { GamePlayerService } from '@app/services/game-player.service';
import { SelectedTileService } from '@app/services/selected-tile.service';
import { DoorState, TileType } from '@common/enums/tile.enum';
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

    private currentDisplay: InfoDisplay | null = null;
    private selectedPositionSubscription?: Subscription;
    private readonly cancelOperation$ = new Subject<void>();
    private readonly tileValues: TileValueMap = DEFAULT_TILE_VALUES;

    constructor() {
        this.baseRenderer = new BaseRenderer(this.boardService);
    }

    get canvas(): HTMLCanvasElement | null {
        return this.baseRenderer.canvas;
    }

    initializeCanvas(canvas: HTMLCanvasElement, zIndex: number = 0, pointerEvents: string = HIDDEN_STYLE_VALUE): void {
        this.baseRenderer.initializeCanvas(canvas, zIndex, pointerEvents);
        this.setupSelectedTileListener();
    }

    ngOnDestroy(): void {
        this.cancelOperation$.next();
        this.cancelOperation$.complete();

        this.selectedPositionSubscription?.unsubscribe();
        this.selectedPositionSubscription = undefined;

        this.clearCurrentDisplay();
        this.baseRenderer.destroy();
    }

    private setupSelectedTileListener(): void {
        if (this.selectedPositionSubscription) {
            this.selectedPositionSubscription.unsubscribe();
            this.selectedPositionSubscription = undefined;
        }

        let lastCheckedPosition: Position | null = null;

        this.selectedPositionSubscription = this.ngZone.runOutsideAngular(() => {
            const checkInterval = setInterval(() => {
                const position = this.selectedTileService.getSelectedPosition()();

                const positionChanged = !this.isSamePosition(position, lastCheckedPosition);

                lastCheckedPosition = position ? { ...position } : null;

                if (position && this.baseRenderer.getInitializationStatus() && positionChanged) {
                    this.processInfoAtPosition(position);
                } else if (!position && this.currentDisplay) {
                    this.ngZone.run(() => {
                        this.clearCurrentDisplay();
                    });
                }
            }, SELECTION_CHECK_INTERVAL_MS);

            return new Subscription(() => {
                clearInterval(checkInterval);
            });
        });
    }

    private isSamePosition(pos1: Position | null, pos2: Position | null): boolean {
        if (!pos1 && !pos2) return true;
        if (!pos1 || !pos2) return false;
        return pos1.row === pos2.row && pos1.col === pos2.col;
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

            this.baseRenderer.clearCanvas();

            this.drawInfo(position, tile, player);

            const displayDuration = TOOLTIP_DISPLAY_DURATION;

            const timeoutId = window.setTimeout(() => {
                this.ngZone.run(() => {
                    this.clearCurrentDisplay();
                    this.selectedTileService.setSelectedPosition(null);
                });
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
            if (tile.type in TILE_EFFECT_DESCRIPTIONS) {
                parts.push(TILE_EFFECT_DESCRIPTIONS[tile.type as TileType]);

                if (tile.type === TileType.Door) {
                    if (tile.doorState === DoorState.Open) {
                        parts.push(INFO_TEXT_LABELS.stateOpen);
                    } else {
                        parts.push(INFO_TEXT_LABELS.stateClose);
                    }
                }
            }

            parts.push(`${INFO_TEXT_LABELS.value}: ${this.getTileValue(tile)}`);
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
        const cellSize = this.baseRenderer.cellSize;
        const x = (position.col + GRID_CELL_CENTER) * cellSize;
        const y = (position.row + GRID_CELL_CENTER) * cellSize;
        return { x, y };
    }

    private setupTextStyle(context: CanvasRenderingContext2D): void {
        context.font = INFO_FONT_SIZE;
        context.textAlign = TEXT_HORIZONTAL_ALIGN;
        context.textBaseline = TEXT_VERTICAL_ALIGN;
        context.fillStyle = TOOLTIP_TEXT_COLOR;
        context.strokeStyle = TOOLTIP_OUTLINE_COLOR;
        context.lineWidth = INFO_STROKE_WIDTH;
    }

    private drawTextBackground(context: CanvasRenderingContext2D, x: number, y: number, text: string): void {
        const lines = text.split('\n');
        const lineHeight = TOOLTIP_LINE_SPACING;
        const padding = TOOLTIP_PADDING * TEXT_PADDING_FACTOR;

        const width = Math.max(...lines.map((line) => context.measureText(line).width)) + padding * 2;

        const height = lineHeight * lines.length + padding * 2;

        const cellSize = this.baseRenderer.cellSize;
        const maxWidth = Math.min(width, cellSize * INFO_BACKGROUND_WIDTH_FACTOR);

        context.fillStyle = TOOLTIP_BGB_COLOR;
        context.fillRect(x - maxWidth / 2, y - height / 2, maxWidth, height);
        context.strokeStyle = TOOLTIP_OUTLINE_COLOR;
        context.lineWidth = 1;
        context.strokeRect(x - maxWidth / 2, y - height / 2, maxWidth, height);
        context.fillStyle = TOOLTIP_TEXT_COLOR;
    }

    private drawText(context: CanvasRenderingContext2D, x: number, y: number, text: string): void {
        const lines = text.split('\n');
        const lineHeight = TOOLTIP_LINE_SPACING;

        const startY = y - ((lines.length - 1) * lineHeight) / 2;

        lines.forEach((line, index) => {
            const lineY = startY + index * lineHeight;

            const cellSize = this.baseRenderer.cellSize;
            const maxWidth = cellSize * INFO_TEXT_WIDTH_FACTOR;
            context.fillText(line, x, lineY, maxWidth);
        });
    }

    private async findPlayerAtPosition(position: Position): Promise<Player | null> {
        const players = this.playerService.getPlayers();
        return players.find((player) => player.position.row === position.row && player.position.col === position.col) || null;
    }

    private clearCurrentDisplay(): void {
        if (this.currentDisplay) {
            try {
                window.clearTimeout(this.currentDisplay.timeoutId);

                if (this.baseRenderer.getInitializationStatus()) {
                    this.baseRenderer.clearCanvas();
                }
            } catch (error) {
                // eslint-disable-next-line no-console
                console.error('Error clearing display:', error);
            } finally {
                this.currentDisplay = null;
            }
        }
    }
}
