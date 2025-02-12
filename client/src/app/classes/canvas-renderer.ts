import { GRID_LINE_COLOR, GRID_LINE_WIDTH, ITEM_IMAGES, TILE_IMAGES } from '@app/constants/edition-view.constant';
import { CanvasItem, CanvasTile, Position } from '@common/interfaces/map-grid.interface';
import { convertGameSizeToNumber } from '../util/game-size.util';
import { Board } from './board';

export class CanvasRenderer {
    private canvasContext!: CanvasRenderingContext2D;
    private imageCache: Record<string, HTMLImageElement> = {};

    constructor(private board: Board) {
        this.board.addObserver(this);
    }

    init(canvasRef: HTMLCanvasElement): void {
        this.canvasContext = canvasRef.getContext('2d')!;
        this.drawGrid(canvasRef.width, canvasRef.height);
    }

    async drawImage(position: Position, imageUrl: string): Promise<void> {
        const x = position.col * this.board.cellSize;
        const y = position.row * this.board.cellSize;

        let img = this.imageCache[imageUrl];

        if (!img) {
            img = new Image();
            img.src = imageUrl;
            await new Promise<void>((resolve, _) => {
                img.onload = () => {
                    this.imageCache[imageUrl] = img;
                    resolve();
                };
            });
        }

        this.canvasContext.drawImage(img, x, y, this.board.cellSize, this.board.cellSize);
    }

    async update(dirtyRegions: Set<Position>): Promise<void> {
        const regionsToProcess = Array.from(dirtyRegions);

        await Promise.all(
            regionsToProcess.map(async (region) => {
                const tile = this.board.getTileAt(region);
                await this.updateTileView(tile);
            }),
        );

        for (const region of regionsToProcess) {
            const item = this.board.findItemAtPosition(region);
            if (item) {
                await this.updateItemView(item);
            }
        }
    }

    async updateItemView(item: CanvasItem): Promise<void> {
        const imageUrl = ITEM_IMAGES[item.type];
        await this.drawImage(item.position, imageUrl);
    }

    async updateTileView(tile: CanvasTile): Promise<void> {
        const imageUrl = TILE_IMAGES[tile.type];
        await this.drawImage(tile.position, imageUrl);
    }

    private drawGrid(width: number, height: number): void {
        this.canvasContext.strokeStyle = GRID_LINE_COLOR;
        this.canvasContext.lineWidth = GRID_LINE_WIDTH;
        const gridSize = convertGameSizeToNumber(this.board.getBoardSize());

        for (let i = 0; i <= gridSize; i++) {
            const xPos = (i * width) / gridSize;
            this.canvasContext.moveTo(xPos, 0);
            this.canvasContext.lineTo(xPos, height);
        }

        for (let y = 0; y <= convertGameSizeToNumber(this.board.getBoardSize()); y++) {
            const yPos = (y * height) / gridSize;
            this.canvasContext.moveTo(0, yPos);
            this.canvasContext.lineTo(width, yPos);
        }

        this.canvasContext.stroke();
    }
}
