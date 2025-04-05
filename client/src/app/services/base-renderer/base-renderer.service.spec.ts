// /* eslint-disable @typescript-eslint/no-explicit-any */
// import { signal } from '@angular/core';
// import { CANVAS_DIMENSION_PX, HIDDEN_STYLE_VALUE } from '@app/constants/canvas-core.constants';
// import { CellDimensions } from '@app/interfaces/canvas.interface';
// import { Position } from '@app/interfaces/game.interface';
// import { BoardStateService } from '@app/services/board-state/board-state.service';
// import { GameSizeConverter } from '@app/utils/game-size.converter';
// import { GameSize } from '@common/enums/game-size.enum';
// import { BaseRenderer } from './base-renderer.service';

// describe('BaseRenderer', () => {
//     let renderer: BaseRenderer;
//     let boardServiceMock: jasmine.SpyObj<BoardStateService>;
//     let mockCanvas: HTMLCanvasElement;
//     let mockCanvasContext: jasmine.SpyObj<CanvasRenderingContext2D>;
//     let mockImage: HTMLImageElement;

//     const SMALL_GRID_SIZE = GameSizeConverter.toNumber(GameSize.Small);
//     const MEDIUM_GRID_SIZE = GameSizeConverter.toNumber(GameSize.Medium);
//     const LARGE_GRID_SIZE = GameSizeConverter.toNumber(GameSize.Large);
//     const TEST_IMAGE_KEY = 'testImage';

//     const testPosition: Position = { row: 1, col: 2 };

//     beforeEach(() => {
//         boardServiceMock = jasmine.createSpyObj('BoardStateService', ['gameSize']);
//         boardServiceMock.gameSize.and.returnValue(GameSize.Small);

//         mockCanvas = document.createElement('canvas');
//         mockCanvasContext = jasmine.createSpyObj('CanvasRenderingContext2D', ['clearRect', 'drawImage']);

//         spyOn(mockCanvas, 'getContext').and.returnValue(mockCanvasContext);

//         mockImage = new Image();

//         renderer = new BaseRenderer(boardServiceMock);
//     });

//     // Minimal test to verify class exists and has basic functionality
//     describe('Class definition', () => {
//         it('should exist as a class', () => {
//             expect(BaseRenderer).toBeDefined();
//         });
//     });

//     describe('constructor', () => {
//         it('should initialize with default values', () => {
//             expect(renderer).toBeTruthy();
//             expect(renderer.canvas).toBeNull();
//             expect(renderer.getInitializationStatus()).toBeFalse();
//         });
//     });

//     describe('canvas getter', () => {
//         it('should return the canvas instance', () => {
//             (renderer as any)._canvas = mockCanvas;
//             expect(renderer.canvas).toBe(mockCanvas);
//         });

//         it('should return null when canvas not initialized', () => {
//             expect(renderer.canvas).toBeNull();
//         });
//     });

//     describe('cellSize getter', () => {
//         it('should calculate correct cell size based on game size', () => {
//             expect(renderer.cellSize).toBe(CANVAS_DIMENSION_PX / SMALL_GRID_SIZE);

//             boardServiceMock.gameSize.and.returnValue(GameSize.Medium);
//             expect(renderer.cellSize).toBe(CANVAS_DIMENSION_PX / MEDIUM_GRID_SIZE);

//             boardServiceMock.gameSize.and.returnValue(GameSize.Large);
//             expect(renderer.cellSize).toBe(CANVAS_DIMENSION_PX / LARGE_GRID_SIZE);
//         });
//     });

//     describe('destroy', () => {
//         it('should call next and complete on destroy subject', () => {
//             const nextSpy = spyOn((renderer as any).destroy$, 'next');
//             const completeSpy = spyOn((renderer as any).destroy$, 'complete');

//             renderer.destroy();

//             expect(nextSpy).toHaveBeenCalled();
//             expect(completeSpy).toHaveBeenCalled();
//         });

//         it('should clear the image cache', () => {
//             (renderer as any).imageCache = { [TEST_IMAGE_KEY]: mockImage };

//             renderer.destroy();

//             expect((renderer as any).imageCache).toEqual({});
//         });
//     });

//     describe('getDestroySubject', () => {
//         it('should return the destroy subject', () => {
//             const destroySubject = renderer.getDestroySubject();
//             expect(destroySubject).toBe((renderer as any).destroy$);
//         });
//     });

//     describe('initializeCanvas', () => {
//         it('should initialize canvas with default parameters', () => {
//             spyOn<any>(renderer, 'setupCanvas');
//             spyOn<any>(renderer, 'setupCanvasContext');
//             spyOn<any>(renderer, 'configureCanvasStyle');
//             spyOn<any>(renderer, 'clearCanvasAndSetInitialized');

//             renderer.initializeCanvas(mockCanvas);

//             expect(renderer['setupCanvas']).toHaveBeenCalledWith(mockCanvas);
//             expect(renderer['setupCanvasContext']).toHaveBeenCalledWith(mockCanvas);
//             expect(renderer['configureCanvasStyle']).toHaveBeenCalledWith(mockCanvas, 0, HIDDEN_STYLE_VALUE);
//             expect(renderer['clearCanvasAndSetInitialized']).toHaveBeenCalled();
//         });

//         it('should initialize canvas with custom parameters', () => {
//             spyOn<any>(renderer, 'setupCanvas');
//             spyOn<any>(renderer, 'setupCanvasContext');
//             spyOn<any>(renderer, 'configureCanvasStyle');
//             spyOn<any>(renderer, 'clearCanvasAndSetInitialized');

//             const zIndex = 5;
//             const pointerEvents = 'auto';
//             renderer.initializeCanvas(mockCanvas, zIndex, pointerEvents);

//             expect(renderer['setupCanvas']).toHaveBeenCalledWith(mockCanvas);
//             expect(renderer['setupCanvasContext']).toHaveBeenCalledWith(mockCanvas);
//             expect(renderer['configureCanvasStyle']).toHaveBeenCalledWith(mockCanvas, zIndex, pointerEvents);
//             expect(renderer['clearCanvasAndSetInitialized']).toHaveBeenCalled();
//         });
//     });

//     describe('clearCanvas', () => {
//         it('should clear the entire canvas', () => {
//             (renderer as any)._canvas = mockCanvas;
//             (renderer as any).canvasContext = mockCanvasContext;

//             renderer.clearCanvas();

//             expect(mockCanvasContext.clearRect).toHaveBeenCalledWith(0, 0, mockCanvas.width, mockCanvas.height);
//         });

//         it('should not attempt to clear if canvas or context is null', () => {
//             renderer.clearCanvas();

//             expect(mockCanvasContext.clearRect).not.toHaveBeenCalled();
//         });
//     });

//     describe('validatePosition', () => {
//         it('should accept valid positions', () => {
//             boardServiceMock.gameSize.and.returnValue(GameSize.Small);

//             expect(() => renderer.validatePosition({ row: 0, col: 0 })).not.toThrow();
//             expect(() => renderer.validatePosition({ row: 9, col: 9 })).not.toThrow();
//             expect(() => renderer.validatePosition({ row: 5, col: 5 })).not.toThrow();
//         });

//         it('should reject positions outside grid boundaries', () => {
//             boardServiceMock.gameSize.and.returnValue(GameSize.Small);

//             const invalidPosition1 = { row: -1, col: 0 };
//             expect(() => renderer.validatePosition(invalidPosition1)).toThrowError(`Invalid position: ${JSON.stringify(invalidPosition1)}`);

//             const invalidPosition2 = { row: 0, col: -1 };
//             expect(() => renderer.validatePosition(invalidPosition2)).toThrowError(`Invalid position: ${JSON.stringify(invalidPosition2)}`);

//             const invalidPosition3 = { row: 10, col: 0 };
//             expect(() => renderer.validatePosition(invalidPosition3)).toThrowError(`Invalid position: ${JSON.stringify(invalidPosition3)}`);

//             const invalidPosition4 = { row: 0, col: 10 };
//             expect(() => renderer.validatePosition(invalidPosition4)).toThrowError(`Invalid position: ${JSON.stringify(invalidPosition4)}`);
//         });
//     });

//     describe('validateInitialization', () => {
//         it('should not throw when canvas is initialized', () => {
//             (renderer as any).isInitialized = signal(true);

//             expect(() => renderer.validateInitialization()).not.toThrow();
//         });

//         it('should throw when canvas is not initialized', () => {
//             expect(() => renderer.validateInitialization()).toThrowError('Canvas not initialized');
//         });
//     });

//     describe('loadImage', () => {
//         it('should resolve with image when loaded successfully', async () => {
//             spyOn(window, 'Image').and.returnValue(mockImage);

//             const imagePromise = renderer.loadImage(TEST_IMAGE_KEY);

//             const loadEvent = new Event('load');
//             mockImage.dispatchEvent(loadEvent);

//             const result = await imagePromise;
//             expect(result).toBe(mockImage);
//             expect(mockImage.src.endsWith(TEST_IMAGE_KEY)).toBeTrue();
//         });

//         it('should reject when image fails to load', async () => {
//             spyOn(window, 'Image').and.returnValue(mockImage);

//             const imagePromise = renderer.loadImage(TEST_IMAGE_KEY);

//             const errorEvent = new Event('error');
//             mockImage.dispatchEvent(errorEvent);

//             await expectAsync(imagePromise).toBeRejectedWithError(`Failed to load image: ${TEST_IMAGE_KEY}`);
//         });
//     });

//     describe('drawImageAtPosition', () => {
//         it('should draw image at the calculated position', () => {
//             (renderer as any)._canvas = mockCanvas;
//             (renderer as any).canvasContext = mockCanvasContext;

//             const mockDimensions: CellDimensions = { x: 50, y: 100, width: 50, height: 50 };
//             spyOn<any>(renderer, 'calculateCellDimensions').and.returnValue(mockDimensions);

//             renderer.drawImageAtPosition(testPosition, mockImage);

//             expect(mockCanvasContext.drawImage).toHaveBeenCalled();
//             const args = mockCanvasContext.drawImage.calls.mostRecent().args;
//             expect(args[0]).toBe(mockImage);
//             expect(args[1]).toBe(mockDimensions.x);
//             expect(args[2]).toBe(mockDimensions.y);
//             expect(args[3]).toBe(mockDimensions.width);
//             expect(args[4]).toBe(mockDimensions.height);
//         });
//     });

//     describe('clearCellAtPosition', () => {
//         it('should clear the specified cell area', () => {
//             (renderer as any)._canvas = mockCanvas;
//             (renderer as any).canvasContext = mockCanvasContext;

//             const mockDimensions: CellDimensions = { x: 50, y: 100, width: 50, height: 50 };
//             spyOn<any>(renderer, 'calculateCellDimensions').and.returnValue(mockDimensions);

//             renderer.clearCellAtPosition(testPosition);

//             expect(mockCanvasContext.clearRect).toHaveBeenCalledWith(mockDimensions.x, mockDimensions.y, mockDimensions.width, mockDimensions.height);
//         });
//     });

//     describe('loadUniqueImages', () => {
//         it('should load and cache unique images', async () => {
//             const loadImageSpy = spyOn(renderer, 'loadImage').and.resolveTo(mockImage);
//             const setCachedImageSpy = spyOn<any>(renderer, 'setCachedImage');
//             spyOn(renderer, 'isImageCached').and.returnValue(false);
//             spyOn(renderer, 'getCachedImage').and.returnValue(mockImage);

//             const urls = new Set(['image1', 'image2']);
//             const imageMap = new Map<string, HTMLImageElement>();

//             await renderer.loadUniqueImages(urls, imageMap);

//             expect(loadImageSpy).toHaveBeenCalledTimes(2);
//             expect(setCachedImageSpy).toHaveBeenCalledTimes(2);
//             expect(imageMap.size).toBe(2);
//             expect(imageMap.get('image1')).toBe(mockImage);
//             expect(imageMap.get('image2')).toBe(mockImage);
//         });

//         it('should use cached images when available', async () => {
//             const loadImageSpy = spyOn(renderer, 'loadImage');
//             spyOn(renderer, 'isImageCached').and.returnValue(true);
//             spyOn(renderer, 'getCachedImage').and.returnValue(mockImage);

//             const urls = new Set(['image1', 'image2']);
//             const imageMap = new Map<string, HTMLImageElement>();

//             await renderer.loadUniqueImages(urls, imageMap);

//             expect(loadImageSpy).not.toHaveBeenCalled();
//             expect(imageMap.size).toBe(2);
//             expect(imageMap.get('image1')).toBe(mockImage);
//             expect(imageMap.get('image2')).toBe(mockImage);
//         });

//         it('should throw an error when loading fails', async () => {
//             spyOn(renderer, 'isImageCached').and.returnValue(false);
//             spyOn(renderer, 'loadImage').and.rejectWith(new Error('Image load error'));

//             const urls = new Set(['image1']);
//             const imageMap = new Map<string, HTMLImageElement>();

//             await expectAsync(renderer.loadUniqueImages(urls, imageMap)).toBeRejectedWithError('Failed to load image: image1');
//         });
//     });

//     describe('getContext', () => {
//         it('should return the canvas context', () => {
//             (renderer as any).canvasContext = mockCanvasContext;

//             expect(renderer.getContext()).toBe(mockCanvasContext);
//         });
//     });

//     describe('image cache methods', () => {
//         it('should check if image is cached', () => {
//             (renderer as any).imageCache = { [TEST_IMAGE_KEY]: mockImage };

//             expect(renderer.isImageCached(TEST_IMAGE_KEY)).toBeTrue();
//             expect(renderer.isImageCached('nonexistentImage')).toBeFalse();
//         });

//         it('should get cached image', () => {
//             (renderer as any).imageCache = { [TEST_IMAGE_KEY]: mockImage };

//             expect(renderer.getCachedImage(TEST_IMAGE_KEY)).toBe(mockImage);
//             expect(renderer.getCachedImage('nonexistentImage')).toBeUndefined();
//         });

//         it('should set cached image', () => {
//             renderer.setCachedImage(TEST_IMAGE_KEY, mockImage);

//             expect((renderer as any).imageCache[TEST_IMAGE_KEY]).toBe(mockImage);
//         });

//         it('should clear image cache', () => {
//             (renderer as any).imageCache = { [TEST_IMAGE_KEY]: mockImage };

//             renderer.clearImageCache();

//             expect((renderer as any).imageCache).toEqual({});
//         });
//     });

//     describe('getInitializationStatus', () => {
//         it('should return the initialization status', () => {
//             expect(renderer.getInitializationStatus()).toBeFalse();

//             (renderer as any).isInitialized.set(true);

//             expect(renderer.getInitializationStatus()).toBeTrue();
//         });
//     });

//     describe('private methods', () => {
//         describe('setupCanvas', () => {
//             it('should set canvas and reset context', () => {
//                 (renderer as any).setupCanvas(mockCanvas);

//                 expect((renderer as any)._canvas).toBe(mockCanvas);
//                 expect((renderer as any).canvasContext).toBeNull();
//             });
//         });

//         describe('setCanvasDimensions', () => {
//             it('should set canvas dimensions to constants', () => {
//                 (renderer as any).setCanvasDimensions(mockCanvas);

//                 expect(mockCanvas.width).toBe(CANVAS_DIMENSION_PX);
//                 expect(mockCanvas.height).toBe(CANVAS_DIMENSION_PX);
//             });
//         });

//         describe('setupCanvasContext', () => {
//             it('should throw error when context cannot be obtained', () => {
//                 (mockCanvas.getContext as jasmine.Spy).and.returnValue(null);

//                 expect(() => (renderer as any).setupCanvasContext(mockCanvas)).toThrowError('Failed to get canvas context');

//                 (mockCanvas.getContext as jasmine.Spy).and.returnValue(mockCanvasContext);
//             });

//             it('should throw error when context is not a CanvasRenderingContext2D', () => {
//                 const nonCanvasContext = Object.create(null);

//                 expect(nonCanvasContext instanceof CanvasRenderingContext2D).toBeFalse();

//                 (mockCanvas.getContext as jasmine.Spy).and.returnValue(nonCanvasContext);

//                 expect(() => (renderer as any).setupCanvasContext(mockCanvas)).toThrowError('Failed to get canvas context');

//                 (mockCanvas.getContext as jasmine.Spy).and.returnValue(mockCanvasContext);
//             });
//         });

//         describe('configureCanvasStyle', () => {
//             it('should set canvas style properties', () => {
//                 const zIndex = 5;
//                 const pointerEvents = 'auto';
//                 (renderer as any).configureCanvasStyle(mockCanvas, zIndex, pointerEvents);

//                 expect(mockCanvas.style.zIndex).toBe(zIndex.toString());
//                 expect(mockCanvas.style.pointerEvents).toBe(pointerEvents);
//             });
//         });

//         describe('clearCanvasAndSetInitialized', () => {
//             it('should clear canvas and set initialized flag', () => {
//                 (renderer as any)._canvas = mockCanvas;
//                 (renderer as any).canvasContext = mockCanvasContext;
//                 const setInitializedSpy = spyOn((renderer as any).isInitialized, 'set');

//                 (renderer as any).clearCanvasAndSetInitialized();

//                 expect(mockCanvasContext.clearRect).toHaveBeenCalledWith(0, 0, mockCanvas.width, mockCanvas.height);
//                 expect(setInitializedSpy).toHaveBeenCalledWith(true);
//             });

//             it('should throw error if canvas or context is null', () => {
//                 (renderer as any)._canvas = null;
//                 (renderer as any).canvasContext = null;

//                 expect(() => (renderer as any).clearCanvasAndSetInitialized()).toThrowError('Canvas not properly initialized');
//             });
//         });

//         describe('calculateCellDimensions', () => {
//             it('should calculate correct cell dimensions', () => {
//                 (renderer as any)._canvas = mockCanvas;
//                 mockCanvas.width = 500;
//                 mockCanvas.height = 500;

//                 boardServiceMock.gameSize.and.returnValue(GameSize.Small);

//                 const dimensions = (renderer as any).calculateCellDimensions(testPosition);

//                 expect(dimensions).toEqual({
//                     x: 100,
//                     y: 50,
//                     width: 50,
//                     height: 50,
//                 });
//             });

//             it('should throw error if canvas is null', () => {
//                 (renderer as any)._canvas = null;

//                 expect(() => (renderer as any).calculateCellDimensions(testPosition)).toThrowError('Canvas not initialized');
//             });
//         });
//     });
// });
