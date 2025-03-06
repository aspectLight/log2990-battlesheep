// import { Injectable, NgZone, OnDestroy, inject } from '@angular/core';
// import { BoardStateService } from '@app/services/board-engine/board-state.service';
// import { GamePlayerService, Player } from '@app/services/gameplay/game-player.service';
// import { SelectedTileService } from '@app/services/gameplay/selected-tile.service';
// import { BaseRendererService } from '@app/services/rendering/element-renderers/base-renderer.service';
// import { isOpenDoor } from '@app/shared/guards/door.guard';
// import { CanvasTile } from '@app/shared/interfaces/canvas/canvas.interface';
// import { Position } from '@app/shared/interfaces/common/position.interface';
// import { TileType } from '@common/enums/tile.enum';
// import { Subject, Subscription } from 'rxjs';

// interface InfoDisplay {
//     position: Position;
//     timeoutId: number;
// }

// const INFO_DISPLAY_TIMEOUT = 5000;
// const CELL_CENTER_OFFSET = 0.5;
// const CHECK_INTERVAL_MS = 100;

// @Injectable({
//     providedIn: 'root',
// })
// export class InfoRendererService extends BaseRendererService implements OnDestroy {
//     private readonly playerService = inject(GamePlayerService);
//     private readonly selectedTileService = inject(SelectedTileService);
//     private readonly ngZone = inject(NgZone);
//     private currentDisplay: InfoDisplay | null = null;
//     private selectedPositionSubscription?: Subscription;
//     private readonly cancelOperation$ = new Subject<void>();
//     private readonly tileValues: Record<TileType, number> = {
//         [TileType.Ice]: 0,
//         [TileType.Grass]: 1,
//         [TileType.Door]: 1,
//         [TileType.Water]: 2,
//         [TileType.Wall]: -1,
//     };

//     constructor(protected override readonly boardService: BoardStateService) {
//         super(boardService);
//     }

//     override initializeCanvas(canvas: HTMLCanvasElement, zIndex: number = 0, pointerEvents: string = 'auto'): void {
//         super.initializeCanvas(canvas, zIndex, pointerEvents);
//         this.setupSelectedTileListener();
//     }

//     override ngOnDestroy(): void {
//         this.cancelOperation$.next();
//         this.cancelOperation$.complete();
//         this.selectedPositionSubscription?.unsubscribe();
//         this.clearCurrentDisplay();
//         super.ngOnDestroy();
//     }

//     private setupSelectedTileListener(): void {
//         // Unsubscribe from previous subscription if exists
//         this.selectedPositionSubscription?.unsubscribe();

//         // Create a new subscription
//         this.selectedPositionSubscription = this.ngZone.runOutsideAngular(() => {
//             // This is a workaround to turn the signal into a stream we can subscribe to
//             const checkInterval = setInterval(() => {
//                 const position = this.selectedTileService.getSelectedPosition()();
//                 if (position && this.isInitialized) {
//                     this.processInfoAtPosition(position);
//                 } else if (!position && this.currentDisplay) {
//                     this.ngZone.run(() => this.clearCurrentDisplay());
//                 }
//             }, CHECK_INTERVAL_MS);

//             // Return a subscription that cleans up the interval when unsubscribed
//             return new Subscription(() => {
//                 clearInterval(checkInterval);
//             });
//         });
//     }

//     private processInfoAtPosition(position: Position): void {
//         if (!this.isInitialized || !this.canvasContext) return;

//         this.ngZone.run(() => {
//             void this.showInfoAtPosition(position);
//         });
//     }

//     private async showInfoAtPosition(position: Position): Promise<void> {
//         if (!this.isInitialized || !this.canvasContext) return;

//         try {
//             this.clearCurrentDisplay();

//             const tile = this.boardService.getTileAt(position);
//             const player = await this.findPlayerAtPosition(position);

//             if (!tile && !player) return;

//             this.clearCanvas();
//             this.drawInfo(position, tile, player);

//             const timeoutId = window.setTimeout(() => {
//                 this.clearCurrentDisplay();
//                 this.selectedTileService.setSelectedPosition(null);
//             }, INFO_DISPLAY_TIMEOUT);

//             this.currentDisplay = { position, timeoutId };
//         } catch (error) {
//             this.clearCurrentDisplay();
//         }
//     }

//     private drawInfo(position: Position, tile: CanvasTile | null, player: Player | null): void {
//         if (!this.canvasContext) return;

//         this.setupTextStyle();
//         const text = this.getDisplayText(tile, player);
//         const { x, y } = this.calculateTextPosition(position);

//         this.drawTextBackground(x, y, text);
//         this.drawText(x, y, text);
//     }

//     private getDisplayText(tile: CanvasTile | null, player: Player | null): string {
//         const parts: string[] = [];

//         if (tile) {
//             const tileTypeKeys = Object.keys(TileType) as (keyof typeof TileType)[];
//             const tileTypeName = tileTypeKeys.find((key) => TileType[key] === tile.type) || 'Unknown';
//             parts.push(`Tile: ${tileTypeName}`);
//             parts.push(`Value: ${this.getTileValue(tile)}`);
//             if (isOpenDoor(tile)) {
//                 parts.push('State: Open');
//             }
//         }

//         if (player) {
//             parts.push(`Player: ${player.name}`);
//         }

//         return parts.join('\n');
//     }

//     private getTileValue(tile: CanvasTile): number {
//         if (tile.type in this.tileValues) {
//             return this.tileValues[tile.type];
//         }
//         return 0;
//     }

//     private calculateTextPosition(position: Position): { x: number; y: number } {
//         const cellWidth = this.cellSize;
//         const x = (position.col + CELL_CENTER_OFFSET) * cellWidth;
//         const y = (position.row + CELL_CENTER_OFFSET) * cellWidth;
//         return { x, y };
//     }

//     private setupTextStyle(): void {
//         if (!this.canvasContext) return;

//         this.canvasContext.font = '14px Arial';
//         this.canvasContext.textAlign = 'center';
//         this.canvasContext.textBaseline = 'middle';
//         this.canvasContext.fillStyle = 'black';
//         this.canvasContext.strokeStyle = 'white';
//         this.canvasContext.lineWidth = 3;
//     }

//     private drawTextBackground(x: number, y: number, text: string): void {
//         if (!this.canvasContext) return;

//         const lines = text.split('\n');
//         const lineHeight = 18;
//         const padding = 10;
//         const width =
//             Math.max(
//                 ...lines.map((line) => {
//                     return this.canvasContext ? this.canvasContext.measureText(line).width : 0;
//                 }),
//             ) +
//             padding * 2;
//         const height = lineHeight * lines.length + padding * 2;

//         this.canvasContext.fillStyle = 'rgba(255, 255, 255, 0.8)';
//         this.canvasContext.fillRect(x - width / 2, y - height / 2, width, height);
//         this.canvasContext.strokeRect(x - width / 2, y - height / 2, width, height);
//         this.canvasContext.fillStyle = 'black';
//     }

//     private drawText(x: number, y: number, text: string): void {
//         if (!this.canvasContext) return;

//         const lines = text.split('\n');
//         const lineHeight = 18;
//         const startY = y - ((lines.length - 1) * lineHeight) / 2;

//         lines.forEach((line, index) => {
//             const lineY = startY + index * lineHeight;
//             if (this.canvasContext) {
//                 this.canvasContext.fillText(line, x, lineY);
//             }
//         });
//     }

//     private async findPlayerAtPosition(position: Position): Promise<Player | null> {
//         const players = await firstValueFrom(this.playerService.getPlayers());
//         return players.find((player) => player.position.row === position.row && player.position.col === position.col) || null;
//     }

//     private clearCurrentDisplay(): void {
//         if (this.currentDisplay) {
//             window.clearTimeout(this.currentDisplay.timeoutId);
//             this.clearCanvas();
//             this.currentDisplay = null;
//         }
//     }
// }
