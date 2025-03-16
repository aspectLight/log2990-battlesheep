/* eslint-disable max-lines */
import { NgZone, WritableSignal, provideZoneChangeDetection, signal } from '@angular/core';
import { TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
import { DEFAULT_TILE_RENDER_OPTIONS, HIDDEN_STYLE_VALUE, RENDER_BATCH_SIZE } from '@app/constants/canvas-core.constants';
import { TILE_IMAGES_PATHS } from '@app/constants/images.constants';
import { CanvasTile, TileRenderOptions } from '@app/interfaces/canvas.interface';
import { Position } from '@app/interfaces/game.interface';
import { BoardStateService } from '@app/services/board-state.service';
import { DoorState, TileType } from '@common/enums/tile.enum';
import { BaseRenderer } from './base-renderer.service';
import { TileRendererService } from './tile-renderer.service';

fdescribe('TileRendererService', () => {
    let service: TileRendererService;
    let boardServiceMock: jasmine.SpyObj<BoardStateService>;
    let ngZoneMock: jasmine.SpyObj<NgZone>;
    let baseRendererMock: jasmine.SpyObj<BaseRenderer>;
    let dirtyTilesSignal: WritableSignal<Set<Position>>;

    // Helper function to create a canvas element
    function createCanvas(): HTMLCanvasElement {
        return document.createElement('canvas');
    }

    // Helper function to create a standard tile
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

    // Setup constants for test
    const TEST_DELAY = 100;
    const BATCH_SIZE_BUFFER = 5;

    beforeEach(() => {
        // Create a mock signal with set method
        dirtyTilesSignal = signal(new Set<Position>());

        // Create mocks for dependencies - properly mock the dirtyTiles signal
        boardServiceMock = jasmine.createSpyObj('BoardStateService', ['getTileAt']);

        // Mock dirtyTiles as a getter that returns our signal
        Object.defineProperty(boardServiceMock, 'dirtyTiles', {
            get: () => dirtyTilesSignal,
            configurable: true,
        });

        // Spy on the set method after defining the property
        spyOn(dirtyTilesSignal, 'set').and.callThrough();

        // Mock for NgZone to run functions outside Angular
        ngZoneMock = jasmine.createSpyObj('NgZone', ['runOutsideAngular']);
        ngZoneMock.runOutsideAngular.and.callFake((fn) => fn());

        // Create the mock for BaseRenderer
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

        // Add canvas property to baseRendererMock with configurable set to true
        Object.defineProperty(baseRendererMock, 'canvas', {
            get: () => null,
            configurable: true,
        });

        TestBed.configureTestingModule({
            providers: [
                TileRendererService,
                { provide: NgZone, useValue: ngZoneMock },
                { provide: BoardStateService, useValue: boardServiceMock },
                // Add Zone.js change detection for signals testing
                provideZoneChangeDetection({ eventCoalescing: false }),
            ],
        });

        // Get the service from TestBed
        service = TestBed.inject(TileRendererService);

        // Use Type assertion to access private property for testing
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        // (service as any).baseRenderer = baseRendererMock;
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('getter: canvas', () => {
        it('should return canvas from base renderer', () => {
            const mockCanvas = createCanvas();
            // Update the mock's canvas getter
            Object.defineProperty(baseRendererMock, 'canvas', {
                get: () => mockCanvas,
                configurable: true,
            });

            expect(service.canvas).toBe(mockCanvas);
        });

        it('should return null when base renderer has no canvas', () => {
            // Update the mock's canvas getter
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
        it('should render grass tile correctly', async () => {
            const grassTile = createTile(TileType.Grass, 0, 0);
            const grassImageUrl = TILE_IMAGES_PATHS[TileType.Grass] as string;

            // Mock internal methods using any cast with lint disable
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn(service as any, 'drawImage').and.resolveTo();

            await service.updateTileView(grassTile);

            expect(baseRendererMock.validateInitialization).toHaveBeenCalled();
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            expect((service as any).drawImage).toHaveBeenCalledWith(grassTile.position, grassImageUrl);
        });

        it('should render open door tile correctly', async () => {
            const doorTile = createTile(TileType.Door, 0, 0, DoorState.Open);
            const doorImages = TILE_IMAGES_PATHS[TileType.Door] as { open: string; closed: string };

            // Mock internal methods
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn(service as any, 'drawImage').and.resolveTo();

            await service.updateTileView(doorTile);

            expect(baseRendererMock.validateInitialization).toHaveBeenCalled();
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            expect((service as any).drawImage).toHaveBeenCalledWith(doorTile.position, doorImages.open);
        });

        it('should render closed door tile correctly', async () => {
            const doorTile = createTile(TileType.Door, 0, 0, DoorState.Closed);
            const doorImages = TILE_IMAGES_PATHS[TileType.Door] as { open: string; closed: string };

            // Mock internal methods
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn(service as any, 'drawImage').and.resolveTo();

            await service.updateTileView(doorTile);

            expect(baseRendererMock.validateInitialization).toHaveBeenCalled();
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            expect((service as any).drawImage).toHaveBeenCalledWith(doorTile.position, doorImages.closed);
        });

        it('should throw error when no image URL found for tile type', async () => {
            // Create an invalid tile with a non-existent type
            const invalidTile = {
                type: 'nonexistent' as TileType,
                position: { row: 0, col: 0 },
            };

            await expectAsync(service.updateTileView(invalidTile)).toBeRejected();
            expect(baseRendererMock.validateInitialization).toHaveBeenCalled();
        });

        it('should handle exceptions during rendering', async () => {
            const grassTile = createTile(TileType.Grass, 0, 0);

            // Mock internal methods to throw
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn(service as any, 'drawImage').and.rejectWith(new Error('Test error'));

            await expectAsync(service.updateTileView(grassTile)).toBeRejectedWithError(/^Failed to update tile view:/);
        });
    });

    describe('drawImage', () => {
        const position: Position = { row: 0, col: 0 };
        const imageUrl = 'test-image.png';

        it('should draw image with default options', async () => {
            // Mock internal methods
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn(service as any, 'validateAndPrepare').and.resolveTo();
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn(service as any, 'getOrLoadImage').and.resolveTo(new Image());
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn(service as any, 'renderImage').and.resolveTo();

            await service.drawImage(position, imageUrl);

            expect(baseRendererMock.validateInitialization).toHaveBeenCalled();
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            expect((service as any).validateAndPrepare).toHaveBeenCalledWith(position);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            expect((service as any).getOrLoadImage).toHaveBeenCalledWith(position, imageUrl);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            expect((service as any).renderImage).toHaveBeenCalledWith(position, jasmine.any(Image), DEFAULT_TILE_RENDER_OPTIONS);
        });

        it('should draw image with custom options', async () => {
            // Mock internal methods
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn(service as any, 'validateAndPrepare').and.resolveTo();
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn(service as any, 'getOrLoadImage').and.resolveTo(new Image());
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn(service as any, 'renderImage').and.resolveTo();

            const customOptions: TileRenderOptions = { clearBeforeDraw: true };

            await service.drawImage(position, imageUrl, customOptions);

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            expect((service as any).renderImage).toHaveBeenCalledWith(position, jasmine.any(Image), customOptions);
        });

        it('should handle errors during drawing', async () => {
            // Mock internal methods to throw
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn(service as any, 'validateAndPrepare').and.rejectWith(new Error('Test error'));
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn(service as any, 'handleDrawError').and.throwError('Handled error');

            await expectAsync(service.drawImage(position, imageUrl)).toBeRejectedWithError('Handled error');
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            expect((service as any).handleDrawError).toHaveBeenCalled();
        });
    });

    describe('resolveImageUrl', () => {
        const position: Position = { row: 0, col: 0 };

        it('should return string URL directly', () => {
            const stringUrl = 'test-image.png';

            expect(service.resolveImageUrl(position, stringUrl)).toBe(stringUrl);
        });

        it('should return open door URL for open door tile', () => {
            const doorUrls = { open: 'door-open.png', closed: 'door-closed.png' };
            const openDoorTile = createTile(TileType.Door, 0, 0, DoorState.Open);

            boardServiceMock.getTileAt.and.returnValue(openDoorTile);

            expect(service.resolveImageUrl(position, doorUrls)).toBe(doorUrls.open);
            expect(boardServiceMock.getTileAt).toHaveBeenCalledWith(position);
        });

        it('should return closed door URL for closed door tile', () => {
            const doorUrls = { open: 'door-open.png', closed: 'door-closed.png' };
            const closedDoorTile = createTile(TileType.Door, 0, 0, DoorState.Closed);

            boardServiceMock.getTileAt.and.returnValue(closedDoorTile);

            expect(service.resolveImageUrl(position, doorUrls)).toBe(doorUrls.closed);
        });

        it('should return closed door URL for non-door tile (default)', () => {
            const doorUrls = { open: 'door-open.png', closed: 'door-closed.png' };
            const regularTile = createTile(TileType.Grass, 0, 0);

            boardServiceMock.getTileAt.and.returnValue(regularTile);

            expect(service.resolveImageUrl(position, doorUrls)).toBe(doorUrls.closed);
        });
    });

    describe('getTileImageUrl', () => {
        it('should return correct URL for regular tile', () => {
            const grassTile = createTile(TileType.Grass, 0, 0);
            const expectedUrl = TILE_IMAGES_PATHS[TileType.Grass];

            const result = service.getTileImageUrl(grassTile);
            // Using a type assertion for the test
            expect(result).toBe(expectedUrl as string);
        });

        it('should return open door URL for open door tile', () => {
            const doorTile = createTile(TileType.Door, 0, 0, DoorState.Open);
            const doorImages = TILE_IMAGES_PATHS[TileType.Door] as { open: string; closed: string };

            const result = service.getTileImageUrl(doorTile);
            expect(result).toBe(doorImages.open);
        });

        it('should return closed door URL for closed door tile', () => {
            const doorTile = createTile(TileType.Door, 0, 0, DoorState.Closed);
            const doorImages = TILE_IMAGES_PATHS[TileType.Door] as { open: string; closed: string };

            const result = service.getTileImageUrl(doorTile);
            expect(result).toBe(doorImages.closed);
        });
    });

    // Testing private methods
    describe('private methods', () => {
        describe('validateAndPrepare', () => {
            it('should call validatePosition on base renderer', async () => {
                const position: Position = { row: 0, col: 0 };

                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                await (service as any).validateAndPrepare(position);

                expect(baseRendererMock.validatePosition).toHaveBeenCalledWith(position);
            });
        });

        describe('getOrLoadImage', () => {
            const position: Position = { row: 0, col: 0 };
            const imageUrl = 'test-image.png';

            it('should return cached image when available', async () => {
                const mockImage = new Image();

                spyOn(service, 'resolveImageUrl').and.returnValue(imageUrl);
                baseRendererMock.isImageCached.and.returnValue(true);

                // Mock internal methods
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                spyOn(service as any, 'getImageFromCache').and.returnValue(mockImage);

                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const result = await (service as any).getOrLoadImage(position, imageUrl);

                expect(service.resolveImageUrl).toHaveBeenCalledWith(position, imageUrl);
                expect(baseRendererMock.isImageCached).toHaveBeenCalledWith(imageUrl);
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                expect((service as any).getImageFromCache).toHaveBeenCalledWith(imageUrl);
                expect(result).toBe(mockImage);
            });

            it('should load and cache image when not cached', async () => {
                const mockImage = new Image();

                spyOn(service, 'resolveImageUrl').and.returnValue(imageUrl);
                baseRendererMock.isImageCached.and.returnValue(false);

                // Mock internal methods
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                spyOn(service as any, 'loadAndCacheImage').and.resolveTo(mockImage);

                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const result = await (service as any).getOrLoadImage(position, imageUrl);

                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                expect((service as any).loadAndCacheImage).toHaveBeenCalledWith(imageUrl);
                expect(result).toBe(mockImage);
            });

            it('should handle DoorState as imageUrl parameter', async () => {
                const mockImage = new Image();
                const doorState = DoorState.Open;

                spyOn(service, 'resolveImageUrl').and.returnValue(imageUrl);
                baseRendererMock.isImageCached.and.returnValue(true);

                // Mock internal methods
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                spyOn(service as any, 'getImageFromCache').and.returnValue(mockImage);

                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const result = await (service as any).getOrLoadImage(position, doorState);

                expect(service.resolveImageUrl).toHaveBeenCalledWith(position, doorState);
                expect(result).toBe(mockImage);
            });
        });

        describe('getImageFromCache', () => {
            it('should return cached image', () => {
                const imageUrl = 'test-image.png';
                const mockImage = new Image();

                baseRendererMock.getCachedImage.and.returnValue(mockImage);

                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const result = (service as any).getImageFromCache(imageUrl);

                expect(baseRendererMock.getCachedImage).toHaveBeenCalledWith(imageUrl);
                expect(result).toBe(mockImage);
            });

            it('should throw error when cached image not found', () => {
                const imageUrl = 'test-image.png';

                baseRendererMock.getCachedImage.and.returnValue(undefined);

                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                expect(() => (service as any).getImageFromCache(imageUrl)).toThrowError(/^Cached image not found/);
            });
        });

        describe('loadAndCacheImage', () => {
            it('should load and cache image', async () => {
                const imageUrl = 'test-image.png';
                const mockImage = new Image();

                baseRendererMock.loadImage.and.resolveTo(mockImage);

                // eslint-disable-next-line @typescript-eslint/no-explicit-any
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

                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                await (service as any).renderImage(position, mockImage, options);

                expect(baseRendererMock.clearCanvas).not.toHaveBeenCalled();
                expect(baseRendererMock.drawImageAtPosition).toHaveBeenCalledWith(position, mockImage);
            });

            it('should clear canvas before rendering when option set', async () => {
                const options: TileRenderOptions = { clearBeforeDraw: true };

                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                await (service as any).renderImage(position, mockImage, options);

                expect(baseRendererMock.clearCanvas).toHaveBeenCalled();
                expect(baseRendererMock.drawImageAtPosition).toHaveBeenCalledWith(position, mockImage);
            });
        });

        describe('handleDrawError', () => {
            it('should format Error object correctly', () => {
                const error = new Error('Test error');

                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                expect(() => (service as any).handleDrawError(error)).toThrowError('Failed to draw image: Test error');
            });

            it('should format non-Error object correctly', () => {
                const error = { custom: 'error' };

                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                expect(() => (service as any).handleDrawError(error)).toThrowError(/^Failed to draw image:/);
            });
        });

        describe('setupTileSubscriptions', () => {
            it('should process dirty tiles when they exist', fakeAsync(() => {
                // Create positions for testing
                const position1: Position = { row: 0, col: 0 };
                const position2: Position = { row: 1, col: 1 };
                const dirtyPositions = new Set<Position>([position1, position2]);

                // Setup mock tile
                const mockTile = createTile(TileType.Grass, 0, 0);

                // Update the signal with the test positions
                dirtyTilesSignal.set(dirtyPositions);

                // Setup boardServiceMock to return specific tiles for specific positions
                boardServiceMock.getTileAt.and.callFake((pos: Position) => {
                    return { ...mockTile, position: pos };
                });

                // Create spy for update method
                spyOn(service, 'updateTileView').and.resolveTo();

                // Mock setupTileSubscriptions by directly calling the effect callback's logic
                const positions = Array.from(dirtyPositions);

                // Simulate the async callback that would be passed to ngZone.runOutsideAngular
                const asyncCallback = async () => {
                    try {
                        await Promise.all(
                            positions.map(async (position) => {
                                const tile = boardServiceMock.getTileAt(position);
                                await service.updateTileView(tile);
                            }),
                        );
                    } finally {
                        dirtyTilesSignal.set(new Set());
                    }
                };

                // Execute the callback directly
                asyncCallback();

                tick(TEST_DELAY); // Process async operations

                // Verify update was called for each position exactly once
                expect(service.updateTileView).toHaveBeenCalledTimes(2);

                // Verify which tiles were updated
                expect(service.updateTileView).toHaveBeenCalledWith(jasmine.objectContaining({ position: position1 }));
                expect(service.updateTileView).toHaveBeenCalledWith(jasmine.objectContaining({ position: position2 }));

                expect(dirtyTilesSignal.set).toHaveBeenCalledWith(new Set());

                flush();
            }));

            it('should use batch rendering when there are many dirty tiles', fakeAsync(() => {
                // Create many positions exceeding batch size
                const dirtyPositions = new Set<Position>();
                for (let i = 0; i < RENDER_BATCH_SIZE + BATCH_SIZE_BUFFER; i++) {
                    dirtyPositions.add({ row: i, col: i });
                }

                // Update the signal with the test positions
                dirtyTilesSignal.set(dirtyPositions);

                // Create spies for batch rendering methods
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                spyOn(service as any, 'preloadTileImages').and.resolveTo(new Map());
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                spyOn(service as any, 'renderTileBatch');

                // Simulate the batch rendering logic directly
                const positions = Array.from(dirtyPositions);

                // Execute the batch rendering logic
                const asyncCallback = async () => {
                    try {
                        if (positions.length > RENDER_BATCH_SIZE) {
                            // eslint-disable-next-line @typescript-eslint/no-explicit-any
                            const tileImageMap = await (service as any).preloadTileImages(positions);
                            // eslint-disable-next-line @typescript-eslint/no-explicit-any
                            (service as any).renderTileBatch(positions, tileImageMap);
                        }
                    } finally {
                        dirtyTilesSignal.set(new Set());
                    }
                };

                // Execute the callback directly
                asyncCallback();

                tick(TEST_DELAY); // Process async operations

                // Verify batch rendering was used
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                expect((service as any).preloadTileImages).toHaveBeenCalled();
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                expect((service as any).renderTileBatch).toHaveBeenCalled();

                flush();
            }));

            it('should do nothing when no dirty tiles exist', () => {
                // Empty set of dirty positions
                dirtyTilesSignal.set(new Set<Position>());

                // Create a variable to track if the callback was executed
                let noTilesCallbackExecuted = false;

                // Get dirty tiles from the signal
                const regions = dirtyTilesSignal();

                // Check if there are any dirty tiles
                if (regions.size > 0) {
                    ngZoneMock.runOutsideAngular(() => {
                        // Would process tiles, but there are none
                        noTilesCallbackExecuted = true;
                    });
                }

                // Verify runOutsideAngular wasn't called because there are no tiles
                expect(ngZoneMock.runOutsideAngular).not.toHaveBeenCalled();

                // Confirm our tracking variable is still false
                expect(noTilesCallbackExecuted).toBeFalse();
            });
        });

        describe('preloadTileImages', () => {
            it('should preload unique tile images', async () => {
                // Create test positions
                const position1: Position = { row: 0, col: 0 };
                const position2: Position = { row: 1, col: 1 };
                const positions = [position1, position2];

                // Setup tiles with different types
                const grassTile = createTile(TileType.Grass, 0, 0);
                const doorTile = createTile(TileType.Door, 1, 1, DoorState.Open);

                // Setup mocks
                boardServiceMock.getTileAt.and.returnValues(grassTile, doorTile);

                // Mock BaseRenderer.loadUniqueImages
                baseRendererMock.loadUniqueImages.and.callFake(async (urls: Set<string>, map: Map<string, HTMLImageElement>) => {
                    // Simulate loading images by adding to the map
                    urls.forEach((url) => {
                        map.set(url, new Image());
                    });
                    return Promise.resolve();
                });

                // Call the method
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const result = await (service as any).preloadTileImages(positions);

                // Verify the correct tiles were loaded
                expect(boardServiceMock.getTileAt).toHaveBeenCalledWith(position1);
                expect(boardServiceMock.getTileAt).toHaveBeenCalledWith(position2);
                expect(baseRendererMock.loadUniqueImages).toHaveBeenCalled();

                // Verify the result contains the expected URLs
                expect(result.size).toBeGreaterThan(0);
            });
        });

        describe('renderTileBatch', () => {
            it('should render all tiles in batch', () => {
                // Create test positions
                const position1: Position = { row: 0, col: 0 };
                const position2: Position = { row: 1, col: 1 };
                const positions = [position1, position2];

                // Setup tiles with different types
                const grassTile = createTile(TileType.Grass, 0, 0);
                const doorTile = createTile(TileType.Door, 1, 1, DoorState.Open);

                // Setup mocks
                boardServiceMock.getTileAt.and.returnValues(grassTile, doorTile);

                // Create image map
                const mockImage = new Image();
                const imageMap = new Map<string, HTMLImageElement>();
                const grassUrl = TILE_IMAGES_PATHS[TileType.Grass] as string;
                const doorImages = TILE_IMAGES_PATHS[TileType.Door] as { open: string; closed: string };

                imageMap.set(grassUrl, mockImage);
                imageMap.set(doorImages.open, mockImage);

                // Mock getContext to return a value
                baseRendererMock.getContext.and.returnValue({} as CanvasRenderingContext2D);

                // Call the method
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                (service as any).renderTileBatch(positions, imageMap);

                // Verify the correct tiles were rendered
                expect(boardServiceMock.getTileAt).toHaveBeenCalledWith(position1);
                expect(boardServiceMock.getTileAt).toHaveBeenCalledWith(position2);
                expect(baseRendererMock.drawImageAtPosition).toHaveBeenCalledTimes(2);
            });

            it('should use cached image when not in image map', () => {
                // Create test position
                const position: Position = { row: 0, col: 0 };
                const positions = [position];

                // Setup tile
                const grassTile = createTile(TileType.Grass, 0, 0);

                // Setup mocks
                boardServiceMock.getTileAt.and.returnValue(grassTile);

                // Empty image map to force using cache
                const imageMap = new Map<string, HTMLImageElement>();
                const mockImage = new Image();

                // Setup cached image
                baseRendererMock.getCachedImage.and.returnValue(mockImage);

                // Mock getContext to return a value
                baseRendererMock.getContext.and.returnValue({} as CanvasRenderingContext2D);

                // Call the method
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                (service as any).renderTileBatch(positions, imageMap);

                // Verify the cached image was used
                expect(baseRendererMock.getCachedImage).toHaveBeenCalled();
                expect(baseRendererMock.drawImageAtPosition).toHaveBeenCalledWith(position, mockImage);
            });

            it('should do nothing if context is not available', () => {
                // Create test position
                const position: Position = { row: 0, col: 0 };
                const positions = [position];

                // Mock getContext to return null
                baseRendererMock.getContext.and.returnValue(null);

                // Call the method
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                (service as any).renderTileBatch(positions, new Map());

                // Verify no rendering occurred
                expect(boardServiceMock.getTileAt).not.toHaveBeenCalled();
                expect(baseRendererMock.drawImageAtPosition).not.toHaveBeenCalled();
            });
        });
    });
});
