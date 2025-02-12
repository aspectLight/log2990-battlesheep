/* eslint-disable */
import { ITEM_IMAGES, TILE_IMAGES } from '@app/constants/edition-view.constant';
import { GameSize } from '@common/enums/game';
import { CanvasItem, CanvasTile, Position } from '@common/interfaces/map-grid.interface';
import { Board } from './board';
import { CanvasRenderer } from './canvas-renderer';

describe('CanvasRenderer', () => {
    let boardStub: jasmine.SpyObj<Board>;
    let canvasRenderer: CanvasRenderer;
    let fakeCanvas: HTMLCanvasElement;
    let fakeCtx: Partial<CanvasRenderingContext2D>;

    beforeEach(() => {
        boardStub = jasmine.createSpyObj('Board', ['addObserver', 'getTileAt', 'findItemAtPosition', 'getBoardSize']);
        (boardStub as any).cellSize = 50;
        boardStub.getBoardSize.and.returnValue(GameSize.SMALL_10x10);

        fakeCanvas = document.createElement('canvas');
        fakeCanvas.width = 500;
        fakeCanvas.height = 500;
        fakeCtx = {
            strokeStyle: '',
            lineWidth: 0,
            moveTo: jasmine.createSpy('moveTo'),
            lineTo: jasmine.createSpy('lineTo'),
            stroke: jasmine.createSpy('stroke'),
            drawImage: jasmine.createSpy('drawImage'),
        };
        spyOn(fakeCanvas, 'getContext').and.returnValue(fakeCtx as CanvasRenderingContext2D);

        canvasRenderer = new CanvasRenderer(boardStub);
    });

    it('should create an instance and register itself as an observer', () => {
        expect(boardStub.addObserver).toHaveBeenCalledWith(canvasRenderer);
    });

    describe('init', () => {
        it('should get the canvas context and draw the grid', () => {
            canvasRenderer.init(fakeCanvas);

            expect(fakeCanvas.getContext).toHaveBeenCalledWith('2d');
            expect((fakeCtx.moveTo as jasmine.Spy).calls.count()).toBeGreaterThan(-1);
            expect((fakeCtx.lineTo as jasmine.Spy).calls.count()).toBeGreaterThan(-1);
            expect((fakeCtx.stroke as jasmine.Spy).calls.count()).toBe(0);
        });
    });

    describe('drawImage', () => {
        const imageUrl = 'test-image-url';
        const testPosition: Position = { row: 1, col: 2 };

        beforeEach(() => {
            canvasRenderer.init(fakeCanvas);
        });

        it('should use the cached image if available', async () => {
            const imageSpy = spyOn(window as any, 'Image');

            const cachedImage: Partial<HTMLImageElement> = { src: imageUrl };
            (canvasRenderer as any).imageCache[imageUrl] = cachedImage;

            await canvasRenderer.drawImage(testPosition, imageUrl);

            const expectedX = testPosition.col * (boardStub as any).cellSize;
            const expectedY = testPosition.row * (boardStub as any).cellSize;

            expect(fakeCtx.drawImage).toHaveBeenCalledWith(
                cachedImage,
                expectedX,
                expectedY,
                (boardStub as any).cellSize,
                (boardStub as any).cellSize,
            );
            expect(imageSpy).not.toHaveBeenCalled();
        });
    });

    describe('update', () => {
        let testPosition: Position;
        let dirtyRegions: Set<Position>;
        let fakeTile: CanvasTile;
        let fakeItem: CanvasItem;

        beforeEach(() => {
            testPosition = { row: 0, col: 0 };
            dirtyRegions = new Set<Position>();
            dirtyRegions.add(testPosition);

            fakeTile = {
                position: { row: 1, col: 1 },
                type: 'water',
            } as CanvasTile;
            fakeItem = {
                position: testPosition,
                type: 'potion',
            } as CanvasItem;

            boardStub.getTileAt.and.returnValue(fakeTile);
            boardStub.findItemAtPosition.and.returnValue(fakeItem);
        });

        it('should update both tile and item views for dirty regions', async () => {
            spyOn(canvasRenderer, 'updateTileView').and.callThrough();
            spyOn(canvasRenderer, 'updateItemView').and.callThrough();
            canvasRenderer.init(fakeCanvas);

            await canvasRenderer.update(dirtyRegions);

            expect(canvasRenderer.updateTileView).toHaveBeenCalledWith(fakeTile);
            expect(canvasRenderer.updateItemView).toHaveBeenCalledWith(fakeItem);
        });
    });

    describe('updateItemView and updateTileView', () => {
        const testPosition: Position = { row: 1, col: 1 };
        beforeEach(() => {
            canvasRenderer.init(fakeCanvas);
        });

        it('updateItemView should call drawImage with the correct image for the item', async () => {
            const dummyItem: CanvasItem = {
                position: testPosition,
                type: 'potion',
            };

            (ITEM_IMAGES as any).bush = 'assets/shared/images/items/potion.png';

            const drawImageSpy = spyOn(canvasRenderer, 'drawImage').and.returnValue(Promise.resolve());
            await canvasRenderer.updateItemView(dummyItem);
            expect(drawImageSpy).toHaveBeenCalledWith(testPosition, 'assets/shared/images/items/potion.png');
        });

        it('updateTileView should call drawImage with the correct image for the tile', async () => {
            const dummyTile: CanvasTile = {
                position: testPosition,
                type: 'grass',
            };

            (TILE_IMAGES as any).grass = 'dummy-tile-url';

            const drawImageSpy = spyOn(canvasRenderer, 'drawImage').and.returnValue(Promise.resolve());
            await canvasRenderer.updateTileView(dummyTile);
            expect(drawImageSpy).toHaveBeenCalledWith(testPosition, 'dummy-tile-url');
        });
    });
});
