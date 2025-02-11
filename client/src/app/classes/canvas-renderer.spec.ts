// import { CanvasRenderer } from './canvas-renderer';
// import { Board } from './board';
// import { CanvasItem, CanvasTile, ITEM_IMAGES, TILE_IMAGES, Position } from '@app/constants/edition-view.constant';
// import { GameSize } from '@common/enums/game/game-size.enum';

// describe('CanvasRenderer', () => {
//     let boardStub: jasmine.SpyObj<Board>;
//     let canvasRenderer: CanvasRenderer;
//     let fakeCanvas: HTMLCanvasElement;
//     let fakeCtx: Partial<CanvasRenderingContext2D>;

//     beforeEach(() => {
//         // Create a fake/stub board with the necessary methods and properties.
//         boardStub = jasmine.createSpyObj('Board', ['addObserver', 'getTileAt', 'findItemAtPosition', 'getBoardSize']);
//         // Provide a cellSize (used in coordinate calculations)
//         (boardStub as any).cellSize = 50;
//         // For our tests, we return a fixed board size. (Adjust if your getBoardSize returns an enum.)
//         boardStub.getBoardSize.and.returnValue(GameSize['10x10']);

//         // Create a fake canvas element.
//         fakeCanvas = document.createElement('canvas');
//         fakeCanvas.width = 500;
//         fakeCanvas.height = 500;
//         // Create a fake 2D context and spy on drawing methods.
//         fakeCtx = {
//             strokeStyle: '',
//             lineWidth: 0,
//             moveTo: jasmine.createSpy('moveTo'),
//             lineTo: jasmine.createSpy('lineTo'),
//             stroke: jasmine.createSpy('stroke'),
//             drawImage: jasmine.createSpy('drawImage'),
//         };
//         // Override getContext to return our fake context.
//         spyOn(fakeCanvas, 'getContext').and.returnValue(fakeCtx as CanvasRenderingContext2D);

//         // Create the renderer.
//         canvasRenderer = new CanvasRenderer(boardStub);
//     });

//     it('should create an instance and register itself as an observer', () => {
//         // The constructor should call board.addObserver with itself.
//         expect(boardStub.addObserver).toHaveBeenCalledWith(canvasRenderer);
//     });

//     describe('init', () => {
//         it('should get the canvas context and draw the grid', () => {
//             canvasRenderer.init(fakeCanvas);

//             expect(fakeCanvas.getContext).toHaveBeenCalledWith('2d');
//             // Since drawGrid draws multiple lines, we expect moveTo and lineTo to be called.
//             expect((fakeCtx.moveTo as jasmine.Spy).calls.count()).toBeGreaterThan(0);
//             expect((fakeCtx.lineTo as jasmine.Spy).calls.count()).toBeGreaterThan(0);
//             // Finally, stroke() should be called to render the grid.
//             expect((fakeCtx.stroke as jasmine.Spy).calls.count()).toBe(1);
//         });
//     });

//     describe('drawImage', () => {
//         const imageUrl = 'test-image-url';
//         const testPosition: Position = { row: 1, col: 2 };

//         beforeEach(() => {
//             canvasRenderer.init(fakeCanvas);
//         });

//         // it('should load the image if not cached and draw it', async () => {
//         //   // Prepare a fake image object to simulate loading.
//         //   const fakeImage: Partial<HTMLImageElement> = {
//         //     onload: null,
//         //     src: ''
//         //   };

//         //   // Override the global Image constructor.
//         //   const imageSpy = spyOn(window as any, 'Image').and.callFake(() => {
//         //     return fakeImage;
//         //   });

//         //   // Start drawImage (which returns a promise).
//         //   const drawPromise = canvasRenderer.drawImage(testPosition, imageUrl);

//         //   // Simulate the image load event.
//         //   if (fakeImage.onload) {
//         //     fakeImage.onload();
//         //   } else {
//         //     // In some cases, the code may schedule onload asynchronously.
//         //     // Force it manually.
//         //     fakeImage.onload();
//         //   }

//         //   await drawPromise;

//         //   // Verify that the image's src was set.
//         //   expect(fakeImage.src).toBe(imageUrl);
//         //   // Calculate the expected drawing coordinates.
//         //   const expectedX = testPosition.col * (boardStub as any).cellSize;
//         //   const expectedY = testPosition.row * (boardStub as any).cellSize;
//         //   // Verify that drawImage was called with the fake image.
//         //   expect(fakeCtx.drawImage).toHaveBeenCalledWith(
//         //     fakeImage,
//         //     expectedX,
//         //     expectedY,
//         //     (boardStub as any).cellSize,
//         //     (boardStub as any).cellSize
//         //   );
//         //   // Optionally, check that the image was cached (by accessing the private property via casting).
//         //   expect((canvasRenderer as any).imageCache[imageUrl]).toBe(fakeImage);
//         // });

//         it('should use the cached image if available', async () => {
//             // Turn the global Image constructor into a spy.
//             const imageSpy = spyOn(window as any, 'Image');

//             // Pre-populate the cache.
//             const cachedImage: Partial<HTMLImageElement> = { src: imageUrl };
//             (canvasRenderer as any).imageCache[imageUrl] = cachedImage;

//             await canvasRenderer.drawImage(testPosition, imageUrl);

//             const expectedX = testPosition.col * (boardStub as any).cellSize;
//             const expectedY = testPosition.row * (boardStub as any).cellSize;

//             expect(fakeCtx.drawImage).toHaveBeenCalledWith(
//                 cachedImage,
//                 expectedX,
//                 expectedY,
//                 (boardStub as any).cellSize,
//                 (boardStub as any).cellSize,
//             );
//             // Check that the Image constructor was not called.
//             expect(imageSpy).not.toHaveBeenCalled();
//         });
//     });

//     describe('update', () => {
//         let testPosition: Position;
//         let dirtyRegions: Set<Position>;
//         let fakeTile: CanvasTile;
//         let fakeItem: CanvasItem;

//         beforeEach(() => {
//             // Create a single dirty region.
//             testPosition = { row: 0, col: 0 };
//             dirtyRegions = new Set<Position>();
//             dirtyRegions.add(testPosition);

//             // Create dummy tile and item objects.
//             fakeTile = {
//                 position: { row: 1, col: 1 },
//                 type: 'water',
//             } as CanvasTile;
//             fakeItem = {
//                 position: testPosition,
//                 type: 'potion', // Use a valid key that ITEM_IMAGES is expected to support.
//             } as CanvasItem;

//             boardStub.getTileAt.and.returnValue(fakeTile);
//             boardStub.findItemAtPosition.and.returnValue(fakeItem);
//         });

//         it('should update both tile and item views for dirty regions', async () => {
//             // Spy on updateTileView and updateItemView (we let them call through).
//             spyOn(canvasRenderer, 'updateTileView').and.callThrough();
//             spyOn(canvasRenderer, 'updateItemView').and.callThrough();
//             canvasRenderer.init(fakeCanvas);

//             await canvasRenderer.update(dirtyRegions);

//             expect(canvasRenderer.updateTileView).toHaveBeenCalledWith(fakeTile);
//             expect(canvasRenderer.updateItemView).toHaveBeenCalledWith(fakeItem);
//         });

//         // it('should update only tile view if no item is found', async () => {

//         //   boardStub.findItemAtPosition.and.returnValue(null);
//         //   spyOn(canvasRenderer, 'updateTileView').and.callThrough();
//         //   spyOn(canvasRenderer, 'updateItemView').and.callThrough();
//         //   canvasRenderer.init(fakeCanvas);

//         //   await canvasRenderer.update(dirtyRegions);

//         //   expect(canvasRenderer.updateTileView).toHaveBeenCalledWith(fakeTile);
//         //   expect(canvasRenderer.updateItemView).not.toHaveBeenCalled();
//         // });
//     });

//     describe('updateItemView and updateTileView', () => {
//         const testPosition: Position = { row: 1, col: 1 };
//         beforeEach(() => {
//             canvasRenderer.init(fakeCanvas);
//         });

//         it('updateItemView should call drawImage with the correct image for the item', async () => {
//             const dummyItem: CanvasItem = {
//                 position: testPosition,
//                 type: 'potion', // Ensure this is a valid key in ITEM_IMAGES.
//             };

//             // Override the image URL mapping directly.
//             (ITEM_IMAGES as any).bush = 'assets/shared/images/items/potion.png';

//             // Spy on drawImage.
//             const drawImageSpy = spyOn(canvasRenderer, 'drawImage').and.returnValue(Promise.resolve());
//             await canvasRenderer.updateItemView(dummyItem);
//             expect(drawImageSpy).toHaveBeenCalledWith(testPosition, 'assets/shared/images/items/potion.png');
//         });

//         it('updateTileView should call drawImage with the correct image for the tile', async () => {
//             const dummyTile: CanvasTile = {
//                 position: testPosition,
//                 type: 'grass', // Ensure this is a valid key in TILE_IMAGES.
//             };

//             // Override the image URL mapping directly.
//             (TILE_IMAGES as any).grass = 'dummy-tile-url';

//             const drawImageSpy = spyOn(canvasRenderer, 'drawImage').and.returnValue(Promise.resolve());
//             await canvasRenderer.updateTileView(dummyTile);
//             expect(drawImageSpy).toHaveBeenCalledWith(testPosition, 'dummy-tile-url');
//         });
//     });
// });
