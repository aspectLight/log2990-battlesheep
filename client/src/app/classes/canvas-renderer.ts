import { ITEM_IMAGES, TILE_IMAGES } from '@app/constants/edition-view.constant';
import { CanvasItem, CanvasTile, Position } from '@common/interfaces/map-grid.interface';
import { Board } from './board';

export class CanvasRenderer {
    private canvasContext: CanvasRenderingContext2D | null = null;
    private imageCache: Record<string, HTMLImageElement> = {};

    constructor(private board: Board) {
        this.board.addObserver(this);
    }

    init(canvasRef: HTMLCanvasElement): void {
        this.canvasContext = canvasRef.getContext('2d');
    }

    async drawImage(position: Position, imageUrl: string): Promise<void> {
        const x = position.col * this.board.cellSize;
        const y = position.row * this.board.cellSize;

        let img = this.imageCache[imageUrl];

        if (!img) {
            img = new Image();
            img.src = imageUrl;
            await new Promise<void>((resolve) => {
                img.onload = () => {
                    this.imageCache[imageUrl] = img;
                    resolve();
                };
            });
        }

        this.canvasContext?.drawImage(img, x, y, this.board.cellSize, this.board.cellSize);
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
}
