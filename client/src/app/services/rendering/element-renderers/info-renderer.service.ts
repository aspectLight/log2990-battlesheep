import { Injectable, OnDestroy, inject } from '@angular/core';
import { BoardStateService } from '@app/services/board-engine/board-state.service';
import { GamePlayerService, Player } from '@app/services/gameplay/game-player.service';
import { BaseRendererService } from '@app/services/rendering/element-renderers/base-renderer.service';
import { isOpenDoor } from '@app/shared/guards/door.guard';
import { CanvasTile } from '@app/shared/interfaces/canvas/canvas.interface';
import { Position } from '@app/shared/interfaces/common/position.interface';
import { TileType } from '@common/enums/tile.enum';
import { firstValueFrom } from 'rxjs';

interface InfoDisplay {
    position: Position;
    timeoutId: number;
}

@Injectable({
    providedIn: 'root',
})
export class InfoRendererService extends BaseRendererService implements OnDestroy {
    private readonly playerService = inject(GamePlayerService);
    private currentDisplay: InfoDisplay | null = null;
    private readonly tileValues: Record<TileType, number> = {
        [TileType.Ice]: 0,
        [TileType.Grass]: 1,
        [TileType.Door]: 1,
        [TileType.Water]: 2,
        [TileType.Wall]: -1,
    };

    constructor(protected override readonly boardService: BoardStateService) {
        super(boardService);
    }

    override ngOnDestroy(): void {
        this.clearCurrentDisplay();
        super.ngOnDestroy();
    }

    async showInfoAtPosition(position: Position): Promise<void> {
        this.validateInitialization();
        this.clearCurrentDisplay();

        const tile = this.boardService.getTileAt(position);
        const player = await this.findPlayerAtPosition(position);

        if (!tile && !player) return;

        this.clearCanvas();
        this.drawInfo(position, tile, player);

        const timeoutId = window.setTimeout(() => {
            this.clearCurrentDisplay();
        }, 5000);

        this.currentDisplay = { position, timeoutId };
    }

    private drawInfo(position: Position, tile: CanvasTile | null, player: Player | null): void {
        if (!this.canvasContext) return;

        const text = this.getDisplayText(tile, player);
        if (!text) return;

        const { x, y } = this.calculateTextPosition(position);

        this.canvasContext.save();
        this.setupTextStyle();
        this.drawTextBackground(x, y, text);
        this.drawText(x, y, text);
        this.canvasContext.restore();
    }

    private getDisplayText(tile: CanvasTile | null, player: Player | null): string {
        if (player) {
            return player.name;
        }
        if (tile) {
            const value = this.getTileValue(tile);
            return value.toString();
        }
        return '';
    }

    private getTileValue(tile: CanvasTile): number {
        if (isOpenDoor(tile)) {
            return this.tileValues[TileType.Door];
        }
        return this.tileValues[tile.type];
    }

    private calculateTextPosition(position: Position): { x: number; y: number } {
        const cellSize = this.cellSize;
        const x = (position.col + 0.5) * cellSize;
        const y = (position.row + 0.5) * cellSize;
        return { x, y };
    }

    private setupTextStyle(): void {
        if (!this.canvasContext) return;

        this.canvasContext.font = '16px Arial';
        this.canvasContext.textAlign = 'center';
        this.canvasContext.textBaseline = 'middle';
    }

    private drawTextBackground(x: number, y: number, text: string): void {
        if (!this.canvasContext) return;

        const padding = 4;
        const metrics = this.canvasContext.measureText(text);
        const backgroundWidth = metrics.width + padding * 2;
        const backgroundHeight = 24;

        this.canvasContext.fillStyle = 'rgba(0, 0, 0, 0.7)';
        this.canvasContext.fillRect(x - backgroundWidth / 2, y - backgroundHeight / 2, backgroundWidth, backgroundHeight);
    }

    private drawText(x: number, y: number, text: string): void {
        if (!this.canvasContext) return;

        this.canvasContext.fillStyle = 'white';
        this.canvasContext.fillText(text, x, y);
    }

    private async findPlayerAtPosition(position: Position): Promise<Player | null> {
        const players = await firstValueFrom(this.playerService.getPlayers());
        return players.find((player) => player.position.row === position.row && player.position.col === position.col) ?? null;
    }

    private clearCurrentDisplay(): void {
        if (this.currentDisplay) {
            window.clearTimeout(this.currentDisplay.timeoutId);
            this.clearCanvas();
            this.currentDisplay = null;
        }
    }
}
