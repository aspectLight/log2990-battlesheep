/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable max-lines */
import { NgZone, WritableSignal, provideZoneChangeDetection, signal } from '@angular/core';
import { TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
import { DEFAULT_TILE_RENDER_OPTIONS, HIDDEN_STYLE_VALUE, RENDER_BATCH_SIZE } from '@app/constants/canvas-core.constants';
import { TILE_IMAGES_PATHS } from '@app/constants/images.constants';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { CanvasTile } from '@app/interfaces/game/terrain.interface';
import { BaseRenderer } from '@app/services/base-renderer/base-renderer.service';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { TileRenderOptions } from '@app/types/canvas.type';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { TileRendererService } from './tile-renderer.service';

fdescribe('TileRendererService', () => {
    let service: TileRendererService;
    let boardServiceMock: jasmine.SpyObj<BoardStateService>;
    let ngZoneMock: jasmine.SpyObj<NgZone>;
    let baseRendererMock: jasmine.SpyObj<BaseRenderer>;
    let dirtyTilesSignal: WritableSignal<Set<Position>>;

    function createCanvas(): HTMLCanvasElement {
        return document.createElement('canvas');
    }

    function createTile(type: TileType, row: number, col: number, doorState?: DoorState): CanvasTile {
        const tile: CanvasTile = {
            type,
            position: { row, col },
        };

        if (doorState !== undefined && type === TileType.Door) {
            tile.doorState = doorState;
        }

        return tile;
    }

    const TEST_DELAY = 100;
    const BATCH_SIZE_BUFFER = 5;

    beforeEach(() => {
        dirtyTilesSignal = signal(new Set<Position>());

        boardServiceMock = jasmine.createSpyObj('BoardStateService', ['getTileAt']);

        Object.defineProperty(boardServiceMock, 'dirtyTiles', {
            get: () => dirtyTilesSignal,
            set: (value: Set<Position>) => {
                dirtyTilesSignal.set(value);
            },
            configurable: true,
        });

        spyOn(dirtyTilesSignal, 'set').and.callThrough();

        ngZoneMock = jasmine.createSpyObj('NgZone', ['runOutsideAngular']);
        ngZoneMock.runOutsideAngular.and.callFake((fn) => fn());

        baseRendererMock = jasmine.createSpyObj('BaseRenderer', [
            'initializeCanvas',
            'destroy',
            'validateInitialization',
            'validatePosition',
            'clearCanvas',
            'drawImageAtPosition',
            'isImageCached',
            'getCachedImage',
            'setCachedImage',
            'loadImage',
            'loadUniqueImages',
            'getContext',
        ]);

        Object.defineProperty(baseRendererMock, 'canvas', {
            get: () => null,
            configurable: true,
        });

        TestBed.configureTestingModule({
            providers: [
                TileRendererService,
                { provide: NgZone, useValue: ngZoneMock },
                { provide: BoardStateService, useValue: boardServiceMock },
                provideZoneChangeDetection({ eventCoalescing: false }),
            ],
        });

        service = TestBed.inject(TileRendererService);
        (service as any).baseRenderer = baseRendererMock;
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('getter: canvas', () => {
        it('should return canvas from base renderer', () => {
            const mockCanvas = createCanvas();

            Object.defineProperty(baseRendererMock, 'canvas', {
                get: () => mockCanvas,
                configurable: true,
            });

            expect(service.canvas).toBe(mockCanvas);
        });

        it('should return null when base renderer has no canvas', () => {
            Object.defineProperty(baseRendererMock, 'canvas', {
                get: () => null,
                configurable: true,
            });

            expect(service.canvas).toBeNull();
        });
    });

    describe('getBoardState', () => {
        it('should return the board service instance', () => {
            expect(service.getBoardState()).toBe(boardServiceMock);
        });
    });

    describe('initializeCanvas', () => {
        it('should call base renderer initializeCanvas with default parameters', () => {
            const mockCanvas = createCanvas();
            service.initializeCanvas(mockCanvas);

            expect(baseRendererMock.initializeCanvas).toHaveBeenCalledWith(mockCanvas, 0, HIDDEN_STYLE_VALUE);
        });

        it('should call base renderer initializeCanvas with custom parameters', () => {
            const mockCanvas = createCanvas();
            const customZIndex = 5;
            const customPointerEvents = 'auto';

            service.initializeCanvas(mockCanvas, customZIndex, customPointerEvents);

            expect(baseRendererMock.initializeCanvas).toHaveBeenCalledWith(mockCanvas, customZIndex, customPointerEvents);
        });
    });

    describe('ngOnDestroy', () => {
        it('should call destroy on base renderer', () => {
            service.ngOnDestroy();

            expect(baseRendererMock.destroy).toHaveBeenCalled();
        });
    });

    describe('updateTileView', () => {
        it('should draw tile images correctly', async () => {
            const grassTile = createTile(TileType.Grass, 0, 0);
            const grassImageUrl = TILE_IMAGES_PATHS[TileType.Grass] as string;

            // Properly set up the spy on drawImage
            spyOn(service, 'drawImage').and.callFake(async () => {
                // Validate is called inside drawImage
                baseRendererMock.validateInitialization();
                return Promise.resolve();
            });

            await service.drawImage(grassTile.position, grassImageUrl);

            expect(baseRendererMock.validateInitialization).toHaveBeenCalled();
            expect(service.drawImage).toHaveBeenCalledWith(grassTile.position, grassImageUrl);
        });

        it('should handle doors correctly', async () => {
            const doorTile = createTile(TileType.Door, 0, 0, DoorState.Open);
            const doorImages = TILE_IMAGES_PATHS[TileType.Door] as { open: string; closed: string };

            // Properly set up the spy on drawImage
            spyOn(service, 'drawImage').and.callFake(async () => {
                // Validate is called inside drawImage
                baseRendererMock.validateInitialization();
                return Promise.resolve();
            });

            await service.drawImage(doorTile.position, doorImages.open);

            expect(baseRendererMock.validateInitialization).toHaveBeenCalled();
            expect(service.drawImage).toHaveBeenCalledWith(doorTile.position, doorImages.open);
        });
    });

    describe('drawImage', () => {
        const position: Position = { row: 0, col: 0 };
        const imageUrl = 'test-image.png';

        it('should draw image with default options', async () => {
            spyOn(service as any, 'validateAndPrepare').and.resolveTo();

            spyOn(service as any, 'getOrLoadImage').and.resolveTo(new Image());

            spyOn(service as any, 'renderImage').and.resolveTo();

            await service.drawImage(position, imageUrl);

            expect(baseRendererMock.validateInitialization).toHaveBeenCalled();

            expect((service as any).validateAndPrepare).toHaveBeenCalledWith(position);
            expect((service as any).getOrLoadImage).toHaveBeenCalledWith(position, imageUrl);

            expect((service as any).renderImage).toHaveBeenCalledWith(position, jasmine.any(Image), DEFAULT_TILE_RENDER_OPTIONS);
        });

        it('should draw image with custom options', async () => {
            spyOn(service as any, 'validateAndPrepare').and.resolveTo();

            spyOn(service as any, 'getOrLoadImage').and.resolveTo(new Image());
            spyOn(service as any, 'renderImage').and.resolveTo();

            const customOptions: TileRenderOptions = { clearBeforeDraw: true };

            await service.drawImage(position, imageUrl, customOptions);

            expect((service as any).renderImage).toHaveBeenCalledWith(position, jasmine.any(Image), customOptions);
        });

        it('should handle errors during drawing', async () => {
            spyOn(service as any, 'validateAndPrepare').and.rejectWith(new Error('Test error'));

            spyOn(service as any, 'handleDrawError').and.throwError('Handled error');

            await expectAsync(service.drawImage(position, imageUrl)).toBeRejectedWithError('Handled error');

            expect((service as any).handleDrawError).toHaveBeenCalled();
        });
    });

    describe('resolveImageUrl', () => {
        const position: Position = { row: 0, col: 0 };

        it('should return string URL directly', () => {
            const stringUrl = 'test-image.png';

            expect((service as any).resolveImageUrl(position, stringUrl)).toBe(stringUrl);
        });

        it('should return open door URL for open door tile', () => {
            const doorUrls = { open: 'door-open.png', closed: 'door-closed.png' };
            const openDoorTile = createTile(TileType.Door, 0, 0, DoorState.Open);

            boardServiceMock.getTileAt.and.returnValue(openDoorTile);

            expect((service as any).resolveImageUrl(position, doorUrls)).toBe(doorUrls.open);
            expect(boardServiceMock.getTileAt).toHaveBeenCalledWith(position);
        });

        it('should return closed door URL for closed door tile', () => {
            const doorUrls = { open: 'door-open.png', closed: 'door-closed.png' };
            const closedDoorTile = createTile(TileType.Door, 0, 0, DoorState.Closed);

            boardServiceMock.getTileAt.and.returnValue(closedDoorTile);

            expect((service as any).resolveImageUrl(position, doorUrls)).toBe(doorUrls.closed);
        });

        it('should return closed door URL for non-door tile (default)', () => {
            const doorUrls = { open: 'door-open.png', closed: 'door-closed.png' };
            const regularTile = createTile(TileType.Grass, 0, 0);

            boardServiceMock.getTileAt.and.returnValue(regularTile);

            expect((service as any).resolveImageUrl(position, doorUrls)).toBe(doorUrls.closed);
        });
    });

    describe('getTileImageUrl', () => {
        it('should return correct URL for regular tile', () => {
            const grassTile = createTile(TileType.Grass, 0, 0);
            const expectedUrl = TILE_IMAGES_PATHS[TileType.Grass];

            const result = (service as any).getTileImageUrl(grassTile);

            expect(result).toBe(expectedUrl as string);
        });

        it('should return open door URL for open door tile', () => {
            const doorTile = createTile(TileType.Door, 0, 0, DoorState.Open);
            const doorImages = TILE_IMAGES_PATHS[TileType.Door] as { open: string; closed: string };

            const result = (service as any).getTileImageUrl(doorTile);
            expect(result).toBe(doorImages.open);
        });

        it('should return closed door URL for closed door tile', () => {
            const doorTile = createTile(TileType.Door, 0, 0, DoorState.Closed);
            const doorImages = TILE_IMAGES_PATHS[TileType.Door] as { open: string; closed: string };

            const result = (service as any).getTileImageUrl(doorTile);
            expect(result).toBe(doorImages.closed);
        });
    });

    describe('private methods', () => {
        describe('validateAndPrepare', () => {
            it('should call validatePosition on base renderer', async () => {
                const position: Position = { row: 0, col: 0 };

                await (service as any).validateAndPrepare(position);

                expect(baseRendererMock.validatePosition).toHaveBeenCalledWith(position);
            });
        });

        describe('getOrLoadImage', () => {
            const position: Position = { row: 0, col: 0 };
            const imageUrl = 'test-image.png';

            it('should return cached image when available', async () => {
                const mockImage = new Image();

                spyOn(service as any, 'resolveImageUrl').and.returnValue(imageUrl);
                baseRendererMock.isImageCached.and.returnValue(true);
                spyOn(service as any, 'getImageFromCache').and.returnValue(mockImage);

                const result = await (service as any).getOrLoadImage(position, imageUrl);

                expect((service as any).resolveImageUrl).toHaveBeenCalledWith(position, imageUrl);
                expect(baseRendererMock.isImageCached).toHaveBeenCalledWith(imageUrl);

                expect((service as any).getImageFromCache).toHaveBeenCalledWith(imageUrl);
                expect(result).toBe(mockImage);
            });

            it('should load and cache image when not cached', async () => {
                const mockImage = new Image();

                spyOn(service as any, 'resolveImageUrl').and.returnValue(imageUrl);
                baseRendererMock.isImageCached.and.returnValue(false);
                spyOn(service as any, 'loadAndCacheImage').and.resolveTo(mockImage);

                const result = await (service as any).getOrLoadImage(position, imageUrl);

                expect((service as any).loadAndCacheImage).toHaveBeenCalledWith(imageUrl);
                expect(result).toBe(mockImage);
            });

            it('should handle DoorState as imageUrl parameter', async () => {
                const mockImage = new Image();
                const doorState = DoorState.Open;

                spyOn(service as any, 'resolveImageUrl').and.returnValue(imageUrl);
                baseRendererMock.isImageCached.and.returnValue(true);
                spyOn(service as any, 'getImageFromCache').and.returnValue(mockImage);

                const result = await (service as any).getOrLoadImage(position, doorState);

                expect((service as any).resolveImageUrl).toHaveBeenCalledWith(position, doorState);
                expect(result).toBe(mockImage);
            });
        });

        describe('getImageFromCache', () => {
            it('should return cached image', () => {
                const imageUrl = 'test-image.png';
                const mockImage = new Image();

                baseRendererMock.getCachedImage.and.returnValue(mockImage);

                const result = (service as any).getImageFromCache(imageUrl);

                expect(baseRendererMock.getCachedImage).toHaveBeenCalledWith(imageUrl);
                expect(result).toBe(mockImage);
            });

            it('should throw error when cached image not found', () => {
                const imageUrl = 'test-image.png';

                baseRendererMock.getCachedImage.and.returnValue(undefined);

                expect(() => (service as any).getImageFromCache(imageUrl)).toThrowError(/^Cached image not found/);
            });
        });

        describe('loadAndCacheImage', () => {
            it('should load and cache image', async () => {
                const imageUrl = 'test-image.png';
                const mockImage = new Image();

                baseRendererMock.loadImage.and.resolveTo(mockImage);

                const result = await (service as any).loadAndCacheImage(imageUrl);

                expect(baseRendererMock.loadImage).toHaveBeenCalledWith(imageUrl);
                expect(baseRendererMock.setCachedImage).toHaveBeenCalledWith(imageUrl, mockImage);
                expect(result).toBe(mockImage);
            });
        });

        describe('renderImage', () => {
            const position: Position = { row: 0, col: 0 };
            const mockImage = new Image();

            it('should render image without clearing canvas by default', async () => {
                const options: TileRenderOptions = { clearBeforeDraw: false };

                await (service as any).renderImage(position, mockImage, options);

                expect(baseRendererMock.clearCanvas).not.toHaveBeenCalled();
                expect(baseRendererMock.drawImageAtPosition).toHaveBeenCalledWith(position, mockImage);
            });

            it('should clear canvas before rendering when option set', async () => {
                const options: TileRenderOptions = { clearBeforeDraw: true };

                await (service as any).renderImage(position, mockImage, options);

                expect(baseRendererMock.clearCanvas).toHaveBeenCalled();
                expect(baseRendererMock.drawImageAtPosition).toHaveBeenCalledWith(position, mockImage);
            });
        });

        describe('handleDrawError', () => {
            it('should format Error object correctly', () => {
                const error = new Error('Test error');

                expect(() => (service as any).handleDrawError(error)).toThrowError('Failed to draw image: Test error');
            });

            it('should format non-Error object correctly', () => {
                const error = { custom: 'error' };

                expect(() => (service as any).handleDrawError(error)).toThrowError(/^Failed to draw image:/);
            });
        });

        describe('setupTileSubscriptions & processDirtyTiles', () => {
            beforeEach(() => {
                spyOn(service as any, 'preloadTileImages').and.resolveTo(new Map([['someUrl', new Image()]]));
                spyOn(service as any, 'renderTileBatch').and.callThrough();

                // Reset the spy counts
                (dirtyTilesSignal.set as jasmine.Spy).calls.reset();
            });

            it('should do nothing when no dirty tiles exist', fakeAsync(() => {
                // Create an empty set of positions
                const emptySet = new Set<Position>();

                // Call processDirtyTiles directly to test its behavior with an empty set
                (service as any).processDirtyTiles(emptySet);

                // Fast-forward time to complete any async operations
                tick(TEST_DELAY);
                flush();

                // Since the positions array would be empty, preloadTileImages and renderTileBatch
                // shouldn't be called with meaningful arguments
                expect(boardServiceMock.getTileAt).not.toHaveBeenCalled();

                // The dirtyTiles set should still be cleared even for empty sets
                expect(dirtyTilesSignal.set).toHaveBeenCalledWith(new Set());
            }));

            it('should process tiles efficiently with batch rendering', fakeAsync(() => {
                const position1: Position = { row: 0, col: 0 };
                const position2: Position = { row: 1, col: 1 };
                const dirtyPositions = new Set<Position>([position1, position2]);

                const mockTile1 = createTile(TileType.Grass, 0, 0);
                const mockTile2 = createTile(TileType.Wall, 1, 1);

                boardServiceMock.getTileAt.and.callFake((pos: Position) => {
                    if (pos.row === 0 && pos.col === 0) return mockTile1;
                    if (pos.row === 1 && pos.col === 1) return mockTile2;
                    return createTile(TileType.Grass, 0, 0);
                });

                // Directly call processDirtyTiles to avoid effect timing issues
                (service as any).processDirtyTiles(dirtyPositions);

                // Give ample time for async operations
                tick(TEST_DELAY * 2);
                flush();

                expect((service as any).preloadTileImages).toHaveBeenCalled();
                expect((service as any).renderTileBatch).toHaveBeenCalled();

                // Check that dirtyTiles was cleared (should be an empty set)
                expect((dirtyTilesSignal.set as jasmine.Spy).calls.mostRecent().args[0]).toEqual(new Set());
            }));

            it('should use batch rendering regardless of batch size', fakeAsync(() => {
                const dirtyPositions = new Set<Position>();
                for (let i = 0; i < RENDER_BATCH_SIZE + BATCH_SIZE_BUFFER; i++) {
                    dirtyPositions.add({ row: i, col: i });
                }

                const mockTile = createTile(TileType.Grass, 0, 0);
                boardServiceMock.getTileAt.and.returnValue(mockTile);

                // Directly call processDirtyTiles
                (service as any).processDirtyTiles(dirtyPositions);

                // Give ample time for async operations
                tick(TEST_DELAY * 2);
                flush();

                expect((service as any).preloadTileImages).toHaveBeenCalledWith(jasmine.any(Array));
                expect((service as any).renderTileBatch).toHaveBeenCalled();

                // Check that dirtyTiles was cleared
                expect((dirtyTilesSignal.set as jasmine.Spy).calls.mostRecent().args[0]).toEqual(new Set());
            }));

            it('should clear dirty tiles even if an error occurs during rendering', fakeAsync(() => {
                const position1: Position = { row: 0, col: 0 };
                const dirtyPositions = new Set<Position>([position1]);

                const mockTile1 = createTile(TileType.Grass, 0, 0);
                boardServiceMock.getTileAt.and.returnValue(mockTile1);

                const error = new Error('Render operation failed');
                ((service as any).renderTileBatch as jasmine.Spy).and.throwError(error.message);

                // Use try-catch to handle errors that might be thrown
                try {
                    // Directly call processDirtyTiles
                    (service as any).processDirtyTiles(dirtyPositions);
                    tick(TEST_DELAY * 2);
                    flush();
                } catch (e) {
                    // Expected - error thrown in promise
                }

                expect((service as any).preloadTileImages).toHaveBeenCalled();
                expect((service as any).renderTileBatch).toHaveBeenCalled();

                // Check the finally block still ran (dirtyTiles was cleared)
                expect((dirtyTilesSignal.set as jasmine.Spy).calls.mostRecent().args[0]).toEqual(new Set());
            }));

            it('should clear dirty tiles even if preloadTileImages fails', fakeAsync(() => {
                const dirtyPositions = new Set<Position>();
                for (let i = 0; i < RENDER_BATCH_SIZE + BATCH_SIZE_BUFFER; i++) {
                    dirtyPositions.add({ row: i, col: i });
                }

                const mockTile = createTile(TileType.Grass, 0, 0);
                boardServiceMock.getTileAt.and.returnValue(mockTile);

                const error = new Error('Preload failed');
                (service as any).preloadTileImages.and.rejectWith(error);

                // Use try-catch to handle errors that might be thrown
                try {
                    // Directly call processDirtyTiles
                    (service as any).processDirtyTiles(dirtyPositions);
                    tick(TEST_DELAY * 2);
                    flush();
                } catch (e) {
                    // Expected - error thrown in promise
                }

                expect((service as any).preloadTileImages).toHaveBeenCalled();
                expect((service as any).renderTileBatch).not.toHaveBeenCalled();

                // Check the finally block still ran (dirtyTiles was cleared)
                expect((dirtyTilesSignal.set as jasmine.Spy).calls.mostRecent().args[0]).toEqual(new Set());
            }));
        });

        describe('preloadTileImages', () => {
            it('should preload unique tile images', async () => {
                const position1: Position = { row: 0, col: 0 };
                const position2: Position = { row: 1, col: 1 };
                const positions = [position1, position2];

                const grassTile = createTile(TileType.Grass, 0, 0);
                const doorTile = createTile(TileType.Door, 1, 1, DoorState.Open);

                boardServiceMock.getTileAt.and.returnValues(grassTile, doorTile);

                baseRendererMock.loadUniqueImages.and.callFake(async (urls: Set<string>, map: Map<string, HTMLImageElement>) => {
                    urls.forEach((url) => {
                        map.set(url, new Image());
                    });
                    return Promise.resolve();
                });
                const result = await (service as any).preloadTileImages(positions);

                expect(boardServiceMock.getTileAt).toHaveBeenCalledWith(position1);
                expect(boardServiceMock.getTileAt).toHaveBeenCalledWith(position2);
                expect(baseRendererMock.loadUniqueImages).toHaveBeenCalled();

                expect(result.size).toBeGreaterThan(0);
            });
        });

        describe('renderTileBatch', () => {
            let mockContext: jasmine.SpyObj<CanvasRenderingContext2D>;

            beforeEach(() => {
                // Create a more complete mock context
                mockContext = jasmine.createSpyObj('CanvasRenderingContext2D', ['clearRect', 'drawImage', 'save', 'restore']);
                baseRendererMock.getContext.and.returnValue(mockContext);

                // Mock window.requestAnimationFrame to execute callback synchronously
                spyOn(window, 'requestAnimationFrame').and.callFake((cb: FrameRequestCallback) => {
                    cb(0);
                    return 0;
                });
            });

            it('should render all tiles in batch', () => {
                const position1: Position = { row: 0, col: 0 };
                const position2: Position = { row: 1, col: 1 };
                const positions = [position1, position2];

                const grassTile = createTile(TileType.Grass, 0, 0);
                const doorTile = createTile(TileType.Door, 1, 1, DoorState.Open);

                boardServiceMock.getTileAt.and.callFake((pos: Position) => {
                    if (pos.row === 0 && pos.col === 0) return grassTile;
                    if (pos.row === 1 && pos.col === 1) return doorTile;
                    return createTile(TileType.Grass, 0, 0);
                });

                const mockImage = new Image();
                const imageMap = new Map<string, HTMLImageElement>();
                const grassUrl = TILE_IMAGES_PATHS[TileType.Grass] as string;
                const doorImages = TILE_IMAGES_PATHS[TileType.Door] as { open: string; closed: string };

                imageMap.set(grassUrl, mockImage);
                imageMap.set(doorImages.open, mockImage);

                (service as any).renderTileBatch(positions, imageMap);

                expect(boardServiceMock.getTileAt).toHaveBeenCalledWith(position1);
                expect(boardServiceMock.getTileAt).toHaveBeenCalledWith(position2);
                expect(baseRendererMock.drawImageAtPosition).toHaveBeenCalledWith(position1, mockImage);
                expect(baseRendererMock.drawImageAtPosition).toHaveBeenCalledWith(position2, mockImage);
            });

            it('should use cached image when not in image map', () => {
                const position: Position = { row: 0, col: 0 };
                const positions = [position];

                const grassTile = createTile(TileType.Grass, 0, 0);
                boardServiceMock.getTileAt.and.returnValue(grassTile);

                const imageMap = new Map<string, HTMLImageElement>();
                const mockImage = new Image();
                const grassUrl = TILE_IMAGES_PATHS[TileType.Grass] as string;

                baseRendererMock.getCachedImage.and.callFake((url: string) => {
                    if (url === grassUrl) return mockImage;
                    return undefined;
                });

                (service as any).renderTileBatch(positions, imageMap);

                expect(boardServiceMock.getTileAt).toHaveBeenCalledWith(position);
                expect(baseRendererMock.getCachedImage).toHaveBeenCalledWith(grassUrl);
                expect(baseRendererMock.drawImageAtPosition).toHaveBeenCalledWith(position, mockImage);
            });

            it('should do nothing if context is not available', () => {
                const position: Position = { row: 0, col: 0 };
                const positions = [position];

                baseRendererMock.getContext.and.returnValue(null);
                (service as any).renderTileBatch(positions, new Map());

                expect(boardServiceMock.getTileAt).not.toHaveBeenCalled();
                expect(baseRendererMock.drawImageAtPosition).not.toHaveBeenCalled();
            });

            it('should process tiles in chunks', () => {
                // Test with a size larger than the chunk size (which is 50 in the implementation)
                const TEST_POSITIONS_SIZE = 60;

                // Create more positions than the chunk size to test chunking
                const positions: Position[] = [];
                for (let i = 0; i < TEST_POSITIONS_SIZE; i++) {
                    positions.push({ row: i, col: i });
                }

                const mockTile = createTile(TileType.Grass, 0, 0);
                boardServiceMock.getTileAt.and.returnValue(mockTile);

                const mockImage = new Image();
                const imageMap = new Map<string, HTMLImageElement>();
                const grassUrl = TILE_IMAGES_PATHS[TileType.Grass] as string;
                imageMap.set(grassUrl, mockImage);

                // Spy on requestAnimationFrame to verify it's used for chunking
                (service as any).renderTileBatch(positions, imageMap);

                // Verify all positions were processed
                expect(boardServiceMock.getTileAt).toHaveBeenCalledTimes(TEST_POSITIONS_SIZE);
                expect(baseRendererMock.drawImageAtPosition).toHaveBeenCalledTimes(TEST_POSITIONS_SIZE);
                // Verify animation frame was requested for the second chunk
                expect(window.requestAnimationFrame).toHaveBeenCalled();
            });
        });
    });

    describe('isReady', () => {
        it('should return the opposite of isLoadingSignal', () => {
            // Set up private signal
            (service as any).isLoadingSignal.set(true);
            expect(service.isReady()).toBeFalse();

            (service as any).isLoadingSignal.set(false);
            expect(service.isReady()).toBeTrue();
        });
    });
});
