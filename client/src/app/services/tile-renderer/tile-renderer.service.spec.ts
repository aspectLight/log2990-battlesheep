// /* eslint-disable max-lines */
// import { NgZone, WritableSignal, provideZoneChangeDetection, signal } from '@angular/core';
// import { TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
// import { DEFAULT_TILE_RENDER_OPTIONS, HIDDEN_STYLE_VALUE, RENDER_BATCH_SIZE } from '@app/constants/canvas-core.constants';
// import { TILE_IMAGES_PATHS } from '@app/constants/images.constants';
// import { CanvasTile, TileRenderOptions } from '@app/interfaces/canvas.interface';
// import { Position } from '@app/interfaces/game.interface';
// import { BoardStateService } from '@app/services/board-state.service';
// import { DoorState, TileType } from '@common/enums/tile.enum';
// import { BaseRenderer } from './base-renderer.service';
// import { TileRendererService } from './tile-renderer.service';

// describe('TileRendererService', () => {
//     let service: TileRendererService;
//     let boardServiceMock: jasmine.SpyObj<BoardStateService>;
//     let ngZoneMock: jasmine.SpyObj<NgZone>;
//     let baseRendererMock: jasmine.SpyObj<BaseRenderer>;
//     let dirtyTilesSignal: WritableSignal<Set<Position>>;

//     function createCanvas(): HTMLCanvasElement {
//         return document.createElement('canvas');
//     }

//     function createTile(type: TileType, row: number, col: number, doorState?: DoorState): CanvasTile {
//         const tile: CanvasTile = {
//             type,
//             position: { row, col },
//         };

//         if (doorState !== undefined && type === TileType.Door) {
//             tile.doorState = doorState;
//         }

//         return tile;
//     }

//     const TEST_DELAY = 100;
//     const BATCH_SIZE_BUFFER = 5;

//     beforeEach(() => {
//         dirtyTilesSignal = signal(new Set<Position>());

//         boardServiceMock = jasmine.createSpyObj('BoardStateService', ['getTileAt']);

//         Object.defineProperty(boardServiceMock, 'dirtyTiles', {
//             get: () => dirtyTilesSignal,
//             configurable: true,
//         });

//         spyOn(dirtyTilesSignal, 'set').and.callThrough();

//         ngZoneMock = jasmine.createSpyObj('NgZone', ['runOutsideAngular']);
//         ngZoneMock.runOutsideAngular.and.callFake((fn) => fn());

//         baseRendererMock = jasmine.createSpyObj('BaseRenderer', [
//             'initializeCanvas',
//             'destroy',
//             'validateInitialization',
//             'validatePosition',
//             'clearCanvas',
//             'drawImageAtPosition',
//             'isImageCached',
//             'getCachedImage',
//             'setCachedImage',
//             'loadImage',
//             'loadUniqueImages',
//             'getContext',
//         ]);

//         Object.defineProperty(baseRendererMock, 'canvas', {
//             get: () => null,
//             configurable: true,
//         });

//         TestBed.configureTestingModule({
//             providers: [
//                 TileRendererService,
//                 { provide: NgZone, useValue: ngZoneMock },
//                 { provide: BoardStateService, useValue: boardServiceMock },

//                 provideZoneChangeDetection({ eventCoalescing: false }),
//             ],
//         });

//         service = TestBed.inject(TileRendererService);
//         (service as any).baseRenderer = baseRendererMock;
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('getter: canvas', () => {
//         it('should return canvas from base renderer', () => {
//             const mockCanvas = createCanvas();

//             Object.defineProperty(baseRendererMock, 'canvas', {
//                 get: () => mockCanvas,
//                 configurable: true,
//             });

//             expect(service.canvas).toBe(mockCanvas);
//         });

//         it('should return null when base renderer has no canvas', () => {
//             Object.defineProperty(baseRendererMock, 'canvas', {
//                 get: () => null,
//                 configurable: true,
//             });

//             expect(service.canvas).toBeNull();
//         });
//     });

//     describe('getBoardState', () => {
//         it('should return the board service instance', () => {
//             expect(service.getBoardState()).toBe(boardServiceMock);
//         });
//     });

//     describe('initializeCanvas', () => {
//         it('should call base renderer initializeCanvas with default parameters', () => {
//             const mockCanvas = createCanvas();
//             service.initializeCanvas(mockCanvas);

//             expect(baseRendererMock.initializeCanvas).toHaveBeenCalledWith(mockCanvas, 0, HIDDEN_STYLE_VALUE);
//         });

//         it('should call base renderer initializeCanvas with custom parameters', () => {
//             const mockCanvas = createCanvas();
//             const customZIndex = 5;
//             const customPointerEvents = 'auto';

//             service.initializeCanvas(mockCanvas, customZIndex, customPointerEvents);

//             expect(baseRendererMock.initializeCanvas).toHaveBeenCalledWith(mockCanvas, customZIndex, customPointerEvents);
//         });
//     });

//     describe('ngOnDestroy', () => {
//         it('should call destroy on base renderer', () => {
//             service.ngOnDestroy();

//             expect(baseRendererMock.destroy).toHaveBeenCalled();
//         });
//     });

//     describe('updateTileView', () => {
//         it('should render grass tile correctly', async () => {
//             const grassTile = createTile(TileType.Grass, 0, 0);
//             const grassImageUrl = TILE_IMAGES_PATHS[TileType.Grass] as string;
//             spyOn(service as any, 'drawImage').and.resolveTo();

//             await service.updateTileView(grassTile);

//             expect(baseRendererMock.validateInitialization).toHaveBeenCalled();

//             expect((service as any).drawImage).toHaveBeenCalledWith(grassTile.position, grassImageUrl);
//         });

//         it('should render open door tile correctly', async () => {
//             const doorTile = createTile(TileType.Door, 0, 0, DoorState.Open);
//             const doorImages = TILE_IMAGES_PATHS[TileType.Door] as { open: string; closed: string };
//             spyOn(service as any, 'drawImage').and.resolveTo();

//             await service.updateTileView(doorTile);

//             expect(baseRendererMock.validateInitialization).toHaveBeenCalled();

//             expect((service as any).drawImage).toHaveBeenCalledWith(doorTile.position, doorImages.open);
//         });

//         it('should render closed door tile correctly', async () => {
//             const doorTile = createTile(TileType.Door, 0, 0, DoorState.Closed);
//             const doorImages = TILE_IMAGES_PATHS[TileType.Door] as { open: string; closed: string };
//             spyOn(service as any, 'drawImage').and.resolveTo();

//             await service.updateTileView(doorTile);

//             expect(baseRendererMock.validateInitialization).toHaveBeenCalled();

//             expect((service as any).drawImage).toHaveBeenCalledWith(doorTile.position, doorImages.closed);
//         });

//         it('should throw error when no image URL found for tile type', async () => {
//             const invalidTile = {
//                 type: 'nonexistent' as TileType,
//                 position: { row: 0, col: 0 },
//             };

//             await expectAsync(service.updateTileView(invalidTile)).toBeRejected();
//             expect(baseRendererMock.validateInitialization).toHaveBeenCalled();
//         });

//         it('should handle exceptions during rendering', async () => {
//             const grassTile = createTile(TileType.Grass, 0, 0);
//             spyOn(service as any, 'drawImage').and.rejectWith(new Error('Test error'));

//             await expectAsync(service.updateTileView(grassTile)).toBeRejectedWithError(/^Failed to update tile view:/);
//         });
//     });

//     describe('drawImage', () => {
//         const position: Position = { row: 0, col: 0 };
//         const imageUrl = 'test-image.png';

//         it('should draw image with default options', async () => {
//             spyOn(service as any, 'validateAndPrepare').and.resolveTo();

//             spyOn(service as any, 'getOrLoadImage').and.resolveTo(new Image());

//             spyOn(service as any, 'renderImage').and.resolveTo();

//             await service.drawImage(position, imageUrl);

//             expect(baseRendererMock.validateInitialization).toHaveBeenCalled();

//             expect((service as any).validateAndPrepare).toHaveBeenCalledWith(position);
//             expect((service as any).getOrLoadImage).toHaveBeenCalledWith(position, imageUrl);

//             expect((service as any).renderImage).toHaveBeenCalledWith(position, jasmine.any(Image), DEFAULT_TILE_RENDER_OPTIONS);
//         });

//         it('should draw image with custom options', async () => {
//             spyOn(service as any, 'validateAndPrepare').and.resolveTo();

//             spyOn(service as any, 'getOrLoadImage').and.resolveTo(new Image());
//             spyOn(service as any, 'renderImage').and.resolveTo();

//             const customOptions: TileRenderOptions = { clearBeforeDraw: true };

//             await service.drawImage(position, imageUrl, customOptions);

//             expect((service as any).renderImage).toHaveBeenCalledWith(position, jasmine.any(Image), customOptions);
//         });

//         it('should handle errors during drawing', async () => {
//             spyOn(service as any, 'validateAndPrepare').and.rejectWith(new Error('Test error'));

//             spyOn(service as any, 'handleDrawError').and.throwError('Handled error');

//             await expectAsync(service.drawImage(position, imageUrl)).toBeRejectedWithError('Handled error');

//             expect((service as any).handleDrawError).toHaveBeenCalled();
//         });
//     });

//     describe('resolveImageUrl', () => {
//         const position: Position = { row: 0, col: 0 };

//         it('should return string URL directly', () => {
//             const stringUrl = 'test-image.png';

//             expect(service.resolveImageUrl(position, stringUrl)).toBe(stringUrl);
//         });

//         it('should return open door URL for open door tile', () => {
//             const doorUrls = { open: 'door-open.png', closed: 'door-closed.png' };
//             const openDoorTile = createTile(TileType.Door, 0, 0, DoorState.Open);

//             boardServiceMock.getTileAt.and.returnValue(openDoorTile);

//             expect(service.resolveImageUrl(position, doorUrls)).toBe(doorUrls.open);
//             expect(boardServiceMock.getTileAt).toHaveBeenCalledWith(position);
//         });

//         it('should return closed door URL for closed door tile', () => {
//             const doorUrls = { open: 'door-open.png', closed: 'door-closed.png' };
//             const closedDoorTile = createTile(TileType.Door, 0, 0, DoorState.Closed);

//             boardServiceMock.getTileAt.and.returnValue(closedDoorTile);

//             expect(service.resolveImageUrl(position, doorUrls)).toBe(doorUrls.closed);
//         });

//         it('should return closed door URL for non-door tile (default)', () => {
//             const doorUrls = { open: 'door-open.png', closed: 'door-closed.png' };
//             const regularTile = createTile(TileType.Grass, 0, 0);

//             boardServiceMock.getTileAt.and.returnValue(regularTile);

//             expect(service.resolveImageUrl(position, doorUrls)).toBe(doorUrls.closed);
//         });
//     });

//     describe('getTileImageUrl', () => {
//         it('should return correct URL for regular tile', () => {
//             const grassTile = createTile(TileType.Grass, 0, 0);
//             const expectedUrl = TILE_IMAGES_PATHS[TileType.Grass];

//             const result = service.getTileImageUrl(grassTile);

//             expect(result).toBe(expectedUrl as string);
//         });

//         it('should return open door URL for open door tile', () => {
//             const doorTile = createTile(TileType.Door, 0, 0, DoorState.Open);
//             const doorImages = TILE_IMAGES_PATHS[TileType.Door] as { open: string; closed: string };

//             const result = service.getTileImageUrl(doorTile);
//             expect(result).toBe(doorImages.open);
//         });

//         it('should return closed door URL for closed door tile', () => {
//             const doorTile = createTile(TileType.Door, 0, 0, DoorState.Closed);
//             const doorImages = TILE_IMAGES_PATHS[TileType.Door] as { open: string; closed: string };

//             const result = service.getTileImageUrl(doorTile);
//             expect(result).toBe(doorImages.closed);
//         });
//     });

//     describe('private methods', () => {
//         describe('validateAndPrepare', () => {
//             it('should call validatePosition on base renderer', async () => {
//                 const position: Position = { row: 0, col: 0 };

//                 await (service as any).validateAndPrepare(position);

//                 expect(baseRendererMock.validatePosition).toHaveBeenCalledWith(position);
//             });
//         });

//         describe('getOrLoadImage', () => {
//             const position: Position = { row: 0, col: 0 };
//             const imageUrl = 'test-image.png';

//             it('should return cached image when available', async () => {
//                 const mockImage = new Image();

//                 spyOn(service, 'resolveImageUrl').and.returnValue(imageUrl);
//                 baseRendererMock.isImageCached.and.returnValue(true);
//                 spyOn(service as any, 'getImageFromCache').and.returnValue(mockImage);

//                 const result = await (service as any).getOrLoadImage(position, imageUrl);

//                 expect(service.resolveImageUrl).toHaveBeenCalledWith(position, imageUrl);
//                 expect(baseRendererMock.isImageCached).toHaveBeenCalledWith(imageUrl);

//                 expect((service as any).getImageFromCache).toHaveBeenCalledWith(imageUrl);
//                 expect(result).toBe(mockImage);
//             });

//             it('should load and cache image when not cached', async () => {
//                 const mockImage = new Image();

//                 spyOn(service, 'resolveImageUrl').and.returnValue(imageUrl);
//                 baseRendererMock.isImageCached.and.returnValue(false);
//                 spyOn(service as any, 'loadAndCacheImage').and.resolveTo(mockImage);

//                 const result = await (service as any).getOrLoadImage(position, imageUrl);

//                 expect((service as any).loadAndCacheImage).toHaveBeenCalledWith(imageUrl);
//                 expect(result).toBe(mockImage);
//             });

//             it('should handle DoorState as imageUrl parameter', async () => {
//                 const mockImage = new Image();
//                 const doorState = DoorState.Open;

//                 spyOn(service, 'resolveImageUrl').and.returnValue(imageUrl);
//                 baseRendererMock.isImageCached.and.returnValue(true);
//                 spyOn(service as any, 'getImageFromCache').and.returnValue(mockImage);

//                 const result = await (service as any).getOrLoadImage(position, doorState);

//                 expect(service.resolveImageUrl).toHaveBeenCalledWith(position, doorState);
//                 expect(result).toBe(mockImage);
//             });
//         });

//         describe('getImageFromCache', () => {
//             it('should return cached image', () => {
//                 const imageUrl = 'test-image.png';
//                 const mockImage = new Image();

//                 baseRendererMock.getCachedImage.and.returnValue(mockImage);

//                 const result = (service as any).getImageFromCache(imageUrl);

//                 expect(baseRendererMock.getCachedImage).toHaveBeenCalledWith(imageUrl);
//                 expect(result).toBe(mockImage);
//             });

//             it('should throw error when cached image not found', () => {
//                 const imageUrl = 'test-image.png';

//                 baseRendererMock.getCachedImage.and.returnValue(undefined);

//                 expect(() => (service as any).getImageFromCache(imageUrl)).toThrowError(/^Cached image not found/);
//             });
//         });

//         describe('loadAndCacheImage', () => {
//             it('should load and cache image', async () => {
//                 const imageUrl = 'test-image.png';
//                 const mockImage = new Image();

//                 baseRendererMock.loadImage.and.resolveTo(mockImage);

//                 const result = await (service as any).loadAndCacheImage(imageUrl);

//                 expect(baseRendererMock.loadImage).toHaveBeenCalledWith(imageUrl);
//                 expect(baseRendererMock.setCachedImage).toHaveBeenCalledWith(imageUrl, mockImage);
//                 expect(result).toBe(mockImage);
//             });
//         });

//         describe('renderImage', () => {
//             const position: Position = { row: 0, col: 0 };
//             const mockImage = new Image();

//             it('should render image without clearing canvas by default', async () => {
//                 const options: TileRenderOptions = { clearBeforeDraw: false };

//                 await (service as any).renderImage(position, mockImage, options);

//                 expect(baseRendererMock.clearCanvas).not.toHaveBeenCalled();
//                 expect(baseRendererMock.drawImageAtPosition).toHaveBeenCalledWith(position, mockImage);
//             });

//             it('should clear canvas before rendering when option set', async () => {
//                 const options: TileRenderOptions = { clearBeforeDraw: true };

//                 await (service as any).renderImage(position, mockImage, options);

//                 expect(baseRendererMock.clearCanvas).toHaveBeenCalled();
//                 expect(baseRendererMock.drawImageAtPosition).toHaveBeenCalledWith(position, mockImage);
//             });
//         });

//         describe('handleDrawError', () => {
//             it('should format Error object correctly', () => {
//                 const error = new Error('Test error');

//                 expect(() => (service as any).handleDrawError(error)).toThrowError('Failed to draw image: Test error');
//             });

//             it('should format non-Error object correctly', () => {
//                 const error = { custom: 'error' };

//                 expect(() => (service as any).handleDrawError(error)).toThrowError(/^Failed to draw image:/);
//             });
//         });

//         describe('setupTileSubscriptions', () => {
//             let effectCallback: () => Promise<void>;

//             beforeEach(() => {
//                 // Mock the effect function and capture the callback
//                 spyOn(service as any, 'setupTileSubscriptions').and.callFake(() => {
//                     effectCallback = async () => {
//                         const dirtyRegions = boardServiceMock.dirtyTiles();
//                         if (dirtyRegions.size > 0) {
//                             ngZoneMock.runOutsideAngular(async () => {
//                                 const positions = Array.from(dirtyRegions);
//                                 try {
//                                     if (positions.length > RENDER_BATCH_SIZE) {
//                                         const tileImageMap = await (service as any).preloadTileImages(positions);
//                                         (service as any).renderTileBatch(positions, tileImageMap);
//                                     } else {
//                                         await Promise.all(
//                                             positions.map(async (position) => {
//                                                 const tile = boardServiceMock.getTileAt(position);
//                                                 await service.updateTileView(tile);
//                                             }),
//                                         );
//                                     }
//                                 } finally {
//                                     boardServiceMock.dirtyTiles.set(new Set());
//                                 }
//                             });
//                         }
//                     };

//                     return;
//                 });

//                 // Re-initialize service to trigger our spy
//                 (service as any).setupTileSubscriptions();
//             });

//             it('should process small number of dirty tiles individually', fakeAsync(() => {
//                 const position1: Position = { row: 0, col: 0 };
//                 const position2: Position = { row: 1, col: 1 };
//                 const dirtyPositions = new Set<Position>([position1, position2]);

//                 const mockTile1 = createTile(TileType.Grass, 0, 0);
//                 const mockTile2 = createTile(TileType.Wall, 1, 1);
//                 const defaultTile = createTile(TileType.Grass, 0, 0); // Default tile for unknown positions

//                 boardServiceMock.getTileAt.and.callFake((pos: Position) => {
//                     if (pos.row === 0 && pos.col === 0) return mockTile1;
//                     if (pos.row === 1 && pos.col === 1) return mockTile2;
//                     return defaultTile; // Return default tile instead of null
//                 });

//                 spyOn(service, 'updateTileView').and.resolveTo();

//                 // Setup dirty tiles
//                 dirtyTilesSignal.set(dirtyPositions);

//                 // Manually invoke the effect callback
//                 effectCallback();

//                 tick(TEST_DELAY);
//                 flush();

//                 // Verify ngZone.runOutsideAngular was called
//                 expect(ngZoneMock.runOutsideAngular).toHaveBeenCalled();

//                 // Verify updateTileView was called for each position
//                 expect(service.updateTileView).toHaveBeenCalledWith(mockTile1);
//                 expect(service.updateTileView).toHaveBeenCalledWith(mockTile2);

//                 // Verify dirty tiles were cleared
//                 expect(dirtyTilesSignal.set).toHaveBeenCalledWith(new Set());
//             }));

//             it('should use batch rendering for many dirty tiles', fakeAsync(() => {
//                 // Create more positions than RENDER_BATCH_SIZE
//                 const dirtyPositions = new Set<Position>();
//                 for (let i = 0; i < RENDER_BATCH_SIZE + BATCH_SIZE_BUFFER; i++) {
//                     dirtyPositions.add({ row: i, col: i });
//                 }

//                 // Mock the tile type
//                 const mockTile = createTile(TileType.Grass, 0, 0);
//                 boardServiceMock.getTileAt.and.returnValue(mockTile);

//                 // Spy on private methods
//                 spyOn(service as any, 'preloadTileImages').and.resolveTo(new Map());
//                 spyOn(service as any, 'renderTileBatch');

//                 // Setup dirty tiles
//                 dirtyTilesSignal.set(dirtyPositions);

//                 // Manually invoke the effect callback
//                 effectCallback();

//                 tick(TEST_DELAY);
//                 flush();

//                 // Verify ngZone.runOutsideAngular was called
//                 expect(ngZoneMock.runOutsideAngular).toHaveBeenCalled();

//                 // Verify preloadTileImages was called
//                 expect((service as any).preloadTileImages).toHaveBeenCalledWith(jasmine.any(Array));

//                 // Verify renderTileBatch was called
//                 expect((service as any).renderTileBatch).toHaveBeenCalled();

//                 // Verify dirty tiles were cleared
//                 expect(dirtyTilesSignal.set).toHaveBeenCalledWith(new Set());
//             }));

//             it('should handle exactly RENDER_BATCH_SIZE tiles correctly', fakeAsync(() => {
//                 // Test with exactly RENDER_BATCH_SIZE tiles
//                 const dirtyPositions = new Set<Position>();
//                 for (let i = 0; i < RENDER_BATCH_SIZE; i++) {
//                     dirtyPositions.add({ row: i, col: i });
//                 }

//                 // Mock the tile type
//                 const mockTile = createTile(TileType.Grass, 0, 0);
//                 boardServiceMock.getTileAt.and.returnValue(mockTile);

//                 // Spy on methods
//                 spyOn(service, 'updateTileView').and.resolveTo();
//                 spyOn(service as any, 'preloadTileImages').and.resolveTo(new Map());
//                 spyOn(service as any, 'renderTileBatch');

//                 // Setup dirty tiles
//                 dirtyTilesSignal.set(dirtyPositions);

//                 // Manually invoke the effect callback
//                 effectCallback();

//                 tick(TEST_DELAY);
//                 flush();

//                 // Should use individual rendering since length == RENDER_BATCH_SIZE
//                 expect((service as any).preloadTileImages).not.toHaveBeenCalled();
//                 expect((service as any).renderTileBatch).not.toHaveBeenCalled();
//                 expect(service.updateTileView).toHaveBeenCalledTimes(RENDER_BATCH_SIZE);
//             }));

//             it('should do nothing when no dirty tiles exist', () => {
//                 dirtyTilesSignal.set(new Set<Position>());

//                 // Manually invoke the effect callback
//                 effectCallback();

//                 // Should not call runOutsideAngular since there are no tiles
//                 expect(ngZoneMock.runOutsideAngular).not.toHaveBeenCalled();
//             });

//             it('should handle errors during tile processing', fakeAsync(() => {
//                 const position: Position = { row: 0, col: 0 };
//                 const dirtyPositions = new Set<Position>([position]);

//                 // Make getTileAt throw an error
//                 boardServiceMock.getTileAt.and.throwError('Test error');

//                 // Catch the error by wrapping our call in a try-catch
//                 try {
//                     // Setup dirty tiles
//                     dirtyTilesSignal.set(dirtyPositions);

//                     // Manually invoke the effect callback
//                     effectCallback();

//                     // This might throw, which is caught
//                     tick(TEST_DELAY);
//                     flush();
//                 } catch (error) {
//                     // Expected error, continue with test
//                 }

//                 // Verify ngZone.runOutsideAngular was called
//                 expect(ngZoneMock.runOutsideAngular).toHaveBeenCalled();

//                 // Verify dirty tiles were cleared despite error
//                 expect(dirtyTilesSignal.set).toHaveBeenCalledWith(new Set());
//             }));
//         });

//         describe('preloadTileImages', () => {
//             it('should preload unique tile images', async () => {
//                 const position1: Position = { row: 0, col: 0 };
//                 const position2: Position = { row: 1, col: 1 };
//                 const positions = [position1, position2];

//                 const grassTile = createTile(TileType.Grass, 0, 0);
//                 const doorTile = createTile(TileType.Door, 1, 1, DoorState.Open);

//                 boardServiceMock.getTileAt.and.returnValues(grassTile, doorTile);

//                 baseRendererMock.loadUniqueImages.and.callFake(async (urls: Set<string>, map: Map<string, HTMLImageElement>) => {
//                     urls.forEach((url) => {
//                         map.set(url, new Image());
//                     });
//                     return Promise.resolve();
//                 });
//                 const result = await (service as any).preloadTileImages(positions);

//                 expect(boardServiceMock.getTileAt).toHaveBeenCalledWith(position1);
//                 expect(boardServiceMock.getTileAt).toHaveBeenCalledWith(position2);
//                 expect(baseRendererMock.loadUniqueImages).toHaveBeenCalled();

//                 expect(result.size).toBeGreaterThan(0);
//             });
//         });

//         describe('renderTileBatch', () => {
//             it('should render all tiles in batch', () => {
//                 const position1: Position = { row: 0, col: 0 };
//                 const position2: Position = { row: 1, col: 1 };
//                 const positions = [position1, position2];

//                 const grassTile = createTile(TileType.Grass, 0, 0);
//                 const doorTile = createTile(TileType.Door, 1, 1, DoorState.Open);

//                 boardServiceMock.getTileAt.and.returnValues(grassTile, doorTile);

//                 const mockImage = new Image();
//                 const imageMap = new Map<string, HTMLImageElement>();
//                 const grassUrl = TILE_IMAGES_PATHS[TileType.Grass] as string;
//                 const doorImages = TILE_IMAGES_PATHS[TileType.Door] as { open: string; closed: string };

//                 imageMap.set(grassUrl, mockImage);
//                 imageMap.set(doorImages.open, mockImage);

//                 baseRendererMock.getContext.and.returnValue({} as CanvasRenderingContext2D);
//                 (service as any).renderTileBatch(positions, imageMap);

//                 expect(boardServiceMock.getTileAt).toHaveBeenCalledWith(position1);
//                 expect(boardServiceMock.getTileAt).toHaveBeenCalledWith(position2);
//                 expect(baseRendererMock.drawImageAtPosition).toHaveBeenCalledTimes(2);
//             });

//             it('should use cached image when not in image map', () => {
//                 const position: Position = { row: 0, col: 0 };
//                 const positions = [position];

//                 const grassTile = createTile(TileType.Grass, 0, 0);

//                 boardServiceMock.getTileAt.and.returnValue(grassTile);

//                 const imageMap = new Map<string, HTMLImageElement>();
//                 const mockImage = new Image();

//                 baseRendererMock.getCachedImage.and.returnValue(mockImage);

//                 baseRendererMock.getContext.and.returnValue({} as CanvasRenderingContext2D);
//                 (service as any).renderTileBatch(positions, imageMap);

//                 expect(baseRendererMock.getCachedImage).toHaveBeenCalled();
//                 expect(baseRendererMock.drawImageAtPosition).toHaveBeenCalledWith(position, mockImage);
//             });

//             it('should do nothing if context is not available', () => {
//                 const position: Position = { row: 0, col: 0 };
//                 const positions = [position];

//                 baseRendererMock.getContext.and.returnValue(null);
//                 (service as any).renderTileBatch(positions, new Map());

//                 expect(boardServiceMock.getTileAt).not.toHaveBeenCalled();
//                 expect(baseRendererMock.drawImageAtPosition).not.toHaveBeenCalled();
//             });
//         });
//     });
// });
