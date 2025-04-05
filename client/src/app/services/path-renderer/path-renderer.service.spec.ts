// /* eslint-disable max-lines */
// import { NgZone, provideZoneChangeDetection } from '@angular/core';
// import { TestBed } from '@angular/core/testing';

// import { BaseRenderer } from './base-renderer.service';
// import { BoardStateService } from './board-state.service';
// import { PathRendererService } from './path-renderer.service';

// import { DEFAULT_PATH_RENDER_OPTIONS, HIDDEN_STYLE_VALUE } from '@app/constants/canvas-core.constants';
// import { Direction, LineParameters, PATH_RENDERER_CONFIG } from '@app/constants/canvas-renderers.constants';
// import { CanvasCoordinate } from '@app/interfaces/canvas.interface';
// import { Position } from '@app/interfaces/game.interface';
// import { GameSize } from '@common/enums/game-size.enum';

// import { Observable, Subject } from 'rxjs';

// describe('PathRendererService', () => {
//     let service: PathRendererService;
//     let mockBoardStateService: jasmine.SpyObj<BoardStateService>;
//     let mockBaseRenderer: jasmine.SpyObj<BaseRenderer>;
//     let mockNgZone: jasmine.SpyObj<NgZone>;
//     let mockCanvas: HTMLCanvasElement;
//     let mockContext: CanvasRenderingContext2D;
//     let mockDestroy$: Subject<void>;
//     let pathStateNextSpy: jasmine.Spy;
//     let pathStateCompleteSpy: jasmine.Spy;
//     let cancelOperationNextSpy: jasmine.Spy;
//     let cancelOperationCompleteSpy: jasmine.Spy;

//     // Constants for testing
//     const GRID_SIZE = 10;
//     const CELL_SIZE = 50;
//     const DOT_RADIUS = 3;
//     const START_X = 10;
//     const START_Y = 10;
//     const MID_X = 20;
//     const END_X = 30;
//     const TOTAL_DOTS = 4;
//     const TEST_X = 50;
//     const TEST_Y = 60;
//     const TEST_RADIUS = 5;

//     beforeEach(() => {
//         mockCanvas = document.createElement('canvas');
//         mockContext = mockCanvas.getContext('2d') as CanvasRenderingContext2D;

//         mockDestroy$ = new Subject<void>();

//         mockBoardStateService = jasmine.createSpyObj('BoardStateService', ['gameSize', 'getGridSize'], {
//             gameSize: jasmine.createSpy().and.returnValue(GameSize.Small),
//         });
//         mockBoardStateService.gameSize.and.returnValue(GameSize.Small);
//         mockBoardStateService.getGridSize.and.returnValue(GRID_SIZE);

//         mockBaseRenderer = jasmine.createSpyObj(
//             'BaseRenderer',
//             ['initializeCanvas', 'clearCanvas', 'getContext', 'validateInitialization', 'getDestroySubject', 'destroy'],
//             {
//                 canvas: mockCanvas,
//                 cellSize: CELL_SIZE,
//             },
//         );

//         mockBaseRenderer.getContext.and.returnValue(mockContext);
//         mockBaseRenderer.getDestroySubject.and.returnValue(mockDestroy$);

//         mockNgZone = jasmine.createSpyObj('NgZone', ['runOutsideAngular']);
//         mockNgZone.runOutsideAngular.and.callFake(<T>(fn: (...args: unknown[]) => T) => fn());

//         TestBed.configureTestingModule({
//             providers: [
//                 PathRendererService,
//                 { provide: BoardStateService, useValue: mockBoardStateService },
//                 { provide: NgZone, useValue: mockNgZone },
//                 { provide: BaseRenderer, useValue: mockBaseRenderer },
//                 provideZoneChangeDetection({ eventCoalescing: false }),
//             ],
//         });

//         service = TestBed.inject(PathRendererService);

//         // Create spies for the Subject methods and store the spy references
//         pathStateNextSpy = jasmine.createSpy('pathStateNextSpy');
//         pathStateCompleteSpy = jasmine.createSpy('pathStateCompleteSpy');
//         cancelOperationNextSpy = jasmine.createSpy('cancelOperationNextSpy');
//         cancelOperationCompleteSpy = jasmine.createSpy('cancelOperationCompleteSpy');

//         (service as unknown).pathState$ = {
//             next: pathStateNextSpy,
//             complete: pathStateCompleteSpy,
//         };

//         (service as unknown).cancelOperation$ = {
//             next: cancelOperationNextSpy,
//             complete: cancelOperationCompleteSpy,
//         };

//         (service as unknown).config = PATH_RENDERER_CONFIG;

//         // Configure mockContext methods and properties
//         spyOn(mockContext, 'beginPath').and.callThrough();
//         spyOn(mockContext, 'arc').and.callThrough();
//         spyOn(mockContext, 'fill').and.callThrough();
//         spyOn(mockContext, 'stroke').and.callThrough();

//         // Set fill and stroke styles to match tests
//         mockContext.fillStyle = 'white';
//         mockContext.strokeStyle = 'black';
//     });

//     afterEach(() => {
//         if (service && typeof service.ngOnDestroy === 'function') {
//             service.ngOnDestroy();
//         }
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('canvas accessor', () => {
//         it('should return the canvas from the base renderer', () => {
//             const result = service.canvas;
//             expect(result).toBe(mockCanvas);
//         });
//     });

//     describe('cellSize accessor', () => {
//         it('should return the cell size from the base renderer', () => {
//             const result = service.cellSize;
//             expect(result).toBe(CELL_SIZE);
//         });
//     });

//     describe('ngOnDestroy', () => {
//         it('should unsubscribe from operations and complete subjects', () => {
//             const subscriptionSpy = jasmine.createSpyObj('Subscription', ['unsubscribe']);
//             (service as unknown).operationSubscription = subscriptionSpy;

//             service.ngOnDestroy();

//             expect(subscriptionSpy.unsubscribe).toHaveBeenCalled();
//             expect((service as unknown).cancelOperation$.next).toHaveBeenCalled();
//             expect((service as unknown).cancelOperation$.complete).toHaveBeenCalled();
//             expect((service as unknown).pathState$.complete).toHaveBeenCalled();
//             expect(mockBaseRenderer.destroy).toHaveBeenCalled();
//         });

//         it('should handle case where no subscription exists', () => {
//             (service as unknown).operationSubscription = undefined;

//             expect(() => service.ngOnDestroy()).not.toThrow();
//             expect((service as unknown).cancelOperation$.next).toHaveBeenCalled();
//         });
//     });

//     describe('initializeCanvas', () => {
//         it('should call base renderer initializeCanvas with correct parameters', () => {
//             const testCanvas = document.createElement('canvas');
//             const testZIndex = 5;
//             const testPointerEvents = 'auto';

//             service.initializeCanvas(testCanvas, testZIndex, testPointerEvents);

//             expect(mockBaseRenderer.initializeCanvas).toHaveBeenCalledWith(testCanvas, testZIndex, testPointerEvents);
//         });

//         it('should use default pointer events if not provided', () => {
//             const testCanvas = document.createElement('canvas');
//             const testZIndex = 5;

//             service.initializeCanvas(testCanvas, testZIndex);

//             expect(mockBaseRenderer.initializeCanvas).toHaveBeenCalledWith(testCanvas, testZIndex, HIDDEN_STYLE_VALUE);
//         });
//     });

//     describe('update', () => {
//         it('should call validateAndPrepare, check path validity, and execute update', async () => {
//             const path = [
//                 { row: 0, col: 0 },
//                 { row: 0, col: 1 },
//             ];
//             spyOn(service as unknown, 'validateAndPrepare').and.resolveTo();
//             spyOn(service as unknown, 'isValidPath').and.returnValue(true);
//             spyOn(service as unknown, 'executePathUpdate').and.resolveTo();

//             await service.update(path);

//             expect((service as unknown).validateAndPrepare).toHaveBeenCalled();
//             expect((service as unknown).isValidPath).toHaveBeenCalledWith(path);
//             expect((service as unknown).executePathUpdate).toHaveBeenCalledWith(path, DEFAULT_PATH_RENDER_OPTIONS);
//         });

//         it('should handle errors properly', async () => {
//             const path = [
//                 { row: 0, col: 0 },
//                 { row: 0, col: 1 },
//             ];
//             const error = new Error('Test error');
//             spyOn(service as unknown, 'validateAndPrepare').and.rejectWith(error);
//             spyOn(service as unknown, 'handleUpdateError').and.callThrough();

//             await expectAsync(service.update(path)).toBeRejected();
//             expect((service as unknown).handleUpdateError).toHaveBeenCalledWith(error);
//         });

//         it('should return early if path is invalid', async () => {
//             const path = [{ row: 0, col: 0 }];
//             spyOn(service as unknown, 'validateAndPrepare').and.resolveTo();
//             spyOn(service as unknown, 'isValidPath').and.returnValue(false);
//             spyOn(service as unknown, 'executePathUpdate');

//             await service.update(path);

//             expect((service as unknown).executePathUpdate).not.toHaveBeenCalled();
//         });
//     });

//     describe('isValidPath', () => {
//         it('should return true for valid paths with 2 or more positions', () => {
//             const validPath = [
//                 { row: 0, col: 0 },
//                 { row: 0, col: 1 },
//             ];

//             expect((service as unknown).isValidPath(validPath)).toBeTrue();
//         });

//         it('should return false for paths with less than 2 positions', () => {
//             const invalidPath = [{ row: 0, col: 0 }];
//             const emptyPath: Position[] = [];

//             expect((service as unknown).isValidPath(invalidPath)).toBeFalse();
//             expect((service as unknown).isValidPath(emptyPath)).toBeFalse();
//         });
//     });

//     describe('validateAndPrepare', () => {
//         it('should call validateInitialization on the base renderer', async () => {
//             await (service as unknown).validateAndPrepare();

//             expect(mockBaseRenderer.validateInitialization).toHaveBeenCalled();
//         });

//         it('should throw error if context is not available', async () => {
//             mockBaseRenderer.getContext.and.returnValue(null);

//             await expectAsync((service as unknown).validateAndPrepare()).toBeRejectedWithError('Canvas context or canvas not available');
//         });

//         it('should throw error if canvas is not available', async () => {
//             Object.defineProperty(mockBaseRenderer, 'canvas', { get: () => null });

//             await expectAsync((service as unknown).validateAndPrepare()).toBeRejectedWithError('Canvas context or canvas not available');
//         });
//     });

//     describe('executePathUpdate', () => {
//         let validPath: Position[];

//         beforeEach(() => {
//             validPath = [
//                 { row: 0, col: 0 },
//                 { row: 0, col: 1 },
//             ];

//             spyOn(service as unknown, 'resetCurrentOperation');
//             spyOn(service as unknown, 'performPathRendering').and.resolveTo();
//         });

//         it('should reset current operation and perform path rendering', async () => {
//             const options = { clearBeforeDraw: true };

//             await (service as unknown).executePathUpdate(validPath, options);

//             expect((service as unknown).resetCurrentOperation).toHaveBeenCalled();
//             expect((service as unknown).performPathRendering).toHaveBeenCalledWith(validPath, options);
//         });
//     });

//     describe('resetCurrentOperation', () => {
//         it('should call next on cancelOperation$ and unsubscribe from operationSubscription if exists', () => {
//             const subscriptionSpy = jasmine.createSpyObj('Subscription', ['unsubscribe']);
//             (service as unknown).operationSubscription = subscriptionSpy;

//             (service as unknown).resetCurrentOperation();

//             expect(cancelOperationNextSpy).toHaveBeenCalled();
//             expect(subscriptionSpy.unsubscribe).toHaveBeenCalled();
//         });

//         it('should handle case where no subscription exists', () => {
//             (service as unknown).operationSubscription = undefined;

//             expect(() => (service as unknown).resetCurrentOperation()).not.toThrow();
//             expect(cancelOperationNextSpy).toHaveBeenCalled();
//         });
//     });

//     describe('performPathRendering', () => {
//         let validPath: Position[];
//         let options: { clearBeforeDraw: boolean };

//         beforeEach(() => {
//             validPath = [
//                 { row: 0, col: 0 },
//                 { row: 0, col: 1 },
//             ];
//             options = { clearBeforeDraw: true };

//             spyOn(service as unknown, 'createRenderingPromise').and.resolveTo();
//         });

//         it('should clear canvas if clearBeforeDraw is true', async () => {
//             await (service as unknown).performPathRendering(validPath, options);

//             expect(mockBaseRenderer.clearCanvas).toHaveBeenCalled();
//         });

//         it('should not clear canvas if clearBeforeDraw is false', async () => {
//             options.clearBeforeDraw = false;

//             await (service as unknown).performPathRendering(validPath, options);

//             expect(mockBaseRenderer.clearCanvas).not.toHaveBeenCalled();
//         });

//         it('should update path state and create rendering promise', async () => {
//             await (service as unknown).performPathRendering(validPath, options);

//             expect(pathStateNextSpy).toHaveBeenCalledWith([...validPath]);
//             expect((service as unknown).createRenderingPromise).toHaveBeenCalledWith(validPath);
//         });
//     });

//     describe('createRenderingPromise', () => {
//         let validPath: Position[];

//         beforeEach(() => {
//             validPath = [
//                 { row: 0, col: 0 },
//                 { row: 0, col: 1 },
//             ];

//             // Create a real Observable instead of a Subject
//             const mockObservable = new Observable<void>((subscriber) => {
//                 // The observable will complete immediately unless manually controlled
//                 subscriber.next();
//                 subscriber.complete();
//             });

//             spyOn(service as unknown, 'createPathRenderObservable').and.returnValue(mockObservable);
//         });

//         it('should reject promise when observable errors', async () => {
//             // Create an Observable that errors
//             const errorObs = new Observable<void>((subscriber) => {
//                 const err = new Error('Test error');
//                 subscriber.error(err);
//             });

//             (service as unknown).createPathRenderObservable.and.returnValue(errorObs);

//             spyOn(service as unknown, 'wrapError').and.callThrough();
//             const promise = (service as unknown).createRenderingPromise(validPath);

//             await expectAsync(promise).toBeRejected();
//             expect((service as unknown).wrapError).toHaveBeenCalled();
//         });
//     });

//     describe('wrapError', () => {
//         it('should return the error if it is already an Error instance', () => {
//             const error = new Error('Test error');

//             const result = (service as unknown).wrapError(error);

//             expect(result).toBe(error);
//         });

//         it('should create a new Error if the input is not an Error instance', () => {
//             const errorObj = { message: 'Test error' };

//             const result = (service as unknown).wrapError(errorObj);

//             expect(result).toBeInstanceOf(Error);
//             expect(result.message).toContain(JSON.stringify(errorObj, null, 2));
//         });
//     });

//     describe('handleUpdateError', () => {
//         it('should throw a wrapped error with "Path update failed" prefix for Error instances', () => {
//             const error = new Error('Test error');

//             expect(() => (service as unknown).handleUpdateError(error)).toThrowError('Path update failed: Test error');
//         });

//         it('should throw a wrapped error with "Path update failed" prefix for non-Error instances', () => {
//             const errorObj = { message: 'Test error' };

//             expect(() => (service as unknown).handleUpdateError(errorObj)).toThrowError(`Path update failed: ${JSON.stringify(errorObj, null, 2)}`);
//         });
//     });

//     describe('createPathRenderObservable', () => {
//         let validPath: Position[];

//         beforeEach(() => {
//             validPath = [
//                 { row: 0, col: 0 },
//                 { row: 0, col: 1 },
//             ];

//             spyOn(service as unknown, 'drawDottedPath');
//         });

//         it('should create observable that calls drawDottedPath and completes successfully', (done) => {
//             const observable = (service as unknown).createPathRenderObservable(validPath);

//             observable.subscribe({
//                 next: () => {
//                     expect((service as unknown).drawDottedPath).toHaveBeenCalledWith(validPath);
//                 },
//                 complete: done,
//                 error: (error: Error) => {
//                     fail(`Should not error: ${error}`);
//                 },
//             });
//         });

//         it('should create observable that propagates errors', (done) => {
//             const testError = new Error('Test error');
//             (service as unknown).drawDottedPath.and.throwError(testError);

//             const observable = (service as unknown).createPathRenderObservable(validPath);

//             observable.subscribe({
//                 next: () => fail('Should not emit next'),
//                 complete: () => fail('Should not complete'),
//                 error: (error: Error) => {
//                     expect(error).toBe(testError);
//                     done();
//                 },
//             });
//         });
//     });

//     describe('drawDottedPath', () => {
//         let validPath: Position[];

//         beforeEach(() => {
//             validPath = [
//                 { row: 0, col: 0 },
//                 { row: 0, col: 1 },
//                 { row: 1, col: 1 },
//             ];

//             spyOn(service as unknown, 'isTurn').and.callFake((path: Position[], index: number) => index === 1);
//             spyOn(service as unknown, 'drawDottedLine');
//         });

//         it('should do nothing if context or canvas is not available', () => {
//             mockBaseRenderer.getContext.and.returnValue(null);

//             (service as unknown).drawDottedPath(validPath);

//             expect((service as unknown).drawDottedLine).not.toHaveBeenCalled();
//         });

//         it('should do nothing if path has less than 2 positions', () => {
//             const shortPath = [{ row: 0, col: 0 }];

//             (service as unknown).drawDottedPath(shortPath);

//             expect((service as unknown).drawDottedLine).not.toHaveBeenCalled();
//         });

//         it('should draw dotted lines for each segment with correct direction detection', () => {
//             (service as unknown).drawDottedPath(validPath);

//             expect((service as unknown).drawDottedLine).toHaveBeenCalledTimes(2);

//             expect((service as unknown).drawDottedLine).toHaveBeenCalledWith(validPath[0], validPath[1], false, Direction.Horizontal);

//             expect((service as unknown).drawDottedLine).toHaveBeenCalledWith(validPath[1], validPath[2], true, Direction.Vertical);
//         });

//         it('should handle errors during drawing', () => {
//             const testError = new Error('Drawing error');
//             (service as unknown).drawDottedLine.and.throwError(testError);

//             expect(() => (service as unknown).drawDottedPath(validPath)).toThrowError('Failed to draw dotted path: Drawing error');
//         });
//     });

//     describe('calculateCoordinates', () => {
//         it('should calculate canvas coordinates from grid position', () => {
//             const position = { row: 2, col: 3 };
//             const config = (service as unknown).config;
//             const expectedX = (position.col + config.half) * CELL_SIZE;
//             const expectedY = (position.row + config.half) * CELL_SIZE;

//             const result = (service as unknown).calculateCoordinates(position);

//             expect(result).toEqual({ x: expectedX, y: expectedY });
//         });
//     });

//     describe('calculateLineParameters', () => {
//         it('should calculate correct line parameters', () => {
//             const start = { x: 10, y: 10 };
//             const end = { x: 40, y: 50 };
//             const dx = 30;
//             const dy = 40;
//             const distance = 50;
//             const dotCount = 5;

//             const result = (service as unknown).calculateLineParameters(start, end);

//             expect(result.dx).toBe(dx);
//             expect(result.dy).toBe(dy);
//             expect(result.distance).toBeCloseTo(distance, 0);
//             expect(result.dotCount).toBe(dotCount);
//         });
//     });

//     describe('drawDotsAlongLine', () => {
//         let start: CanvasCoordinate;
//         let params: LineParameters;

//         beforeEach(() => {
//             start = { x: 10, y: 10 };
//             params = {
//                 dx: 30,
//                 dy: 0,
//                 distance: 30,
//                 dotCount: 3,
//             };

//             spyOn(service as unknown, 'drawDot');
//             spyOn(service as unknown, 'drawInnerDot');
//         });

//         it('should draw dots at regular intervals along the line', () => {
//             (service as unknown).drawDotsAlongLine(start, params, DOT_RADIUS, Direction.Horizontal);

//             expect((service as unknown).drawDot).toHaveBeenCalledTimes(TOTAL_DOTS);
//             expect((service as unknown).drawDot).toHaveBeenCalledWith(START_X, START_Y, DOT_RADIUS);
//             expect((service as unknown).drawDot).toHaveBeenCalledWith(MID_X, START_Y, DOT_RADIUS);
//             expect((service as unknown).drawDot).toHaveBeenCalledWith(END_X, START_Y, DOT_RADIUS);
//             expect((service as unknown).drawDot).toHaveBeenCalledWith(START_X + params.dx, START_Y, DOT_RADIUS);
//         });

//         it('should draw inner dots at endpoints for horizontal lines', () => {
//             (service as unknown).drawDotsAlongLine(start, params, DOT_RADIUS, Direction.Horizontal);

//             expect((service as unknown).drawInnerDot).toHaveBeenCalledTimes(2);
//             expect((service as unknown).drawInnerDot).toHaveBeenCalledWith(START_X, START_Y, DOT_RADIUS);
//             expect((service as unknown).drawInnerDot).toHaveBeenCalledWith(START_X + params.dx, START_Y, DOT_RADIUS);
//         });

//         it('should not draw inner dots for vertical lines', () => {
//             (service as unknown).drawDotsAlongLine(start, params, DOT_RADIUS, Direction.Vertical);

//             expect((service as unknown).drawInnerDot).not.toHaveBeenCalled();
//         });

//         it('should handle zero distance case', () => {
//             params.distance = 0;
//             params.dotCount = 0;

//             (service as unknown).drawDotsAlongLine(start, params, DOT_RADIUS, Direction.Horizontal);

//             expect((service as unknown).drawDot).toHaveBeenCalledTimes(1);
//             expect((service as unknown).drawDot).toHaveBeenCalledWith(START_X, START_Y, DOT_RADIUS);
//             expect((service as unknown).drawInnerDot).toHaveBeenCalledTimes(1);
//         });
//     });

//     describe('drawDottedLine', () => {
//         let from: Position;
//         let to: Position;

//         beforeEach(() => {
//             from = { row: 0, col: 0 };
//             to = { row: 0, col: 1 };

//             spyOn(service as unknown, 'calculateCoordinates').and.returnValues({ x: 25, y: 25 }, { x: 75, y: 25 });
//             spyOn(service as unknown, 'calculateLineParameters').and.returnValue({
//                 dx: 50,
//                 dy: 0,
//                 distance: 50,
//                 dotCount: 5,
//             });
//             spyOn(service as unknown, 'drawDotsAlongLine');
//         });

//         it('should calculate coordinates, line parameters, and draw dots', () => {
//             (service as unknown).drawDottedLine(from, to, false, Direction.Horizontal);

//             expect((service as unknown).calculateCoordinates).toHaveBeenCalledWith(from);
//             expect((service as unknown).calculateCoordinates).toHaveBeenCalledWith(to);
//             expect((service as unknown).calculateLineParameters).toHaveBeenCalledWith({ x: 25, y: 25 }, { x: 75, y: 25 });
//             expect((service as unknown).drawDotsAlongLine).toHaveBeenCalledWith(
//                 { x: 25, y: 25 },
//                 {
//                     dx: 50,
//                     dy: 0,
//                     distance: 50,
//                     dotCount: 5,
//                 },
//                 PATH_RENDERER_CONFIG.dotRadius,
//                 Direction.Horizontal,
//             );
//         });

//         it('should use turnDotRadius for turns', () => {
//             (service as unknown).drawDottedLine(from, to, true, Direction.Horizontal);

//             expect((service as unknown).drawDotsAlongLine).toHaveBeenCalledWith(
//                 jasmine.any(Object),
//                 jasmine.any(Object),
//                 PATH_RENDERER_CONFIG.turnDotRadius,
//                 Direction.Horizontal,
//             );
//         });

//         it('should do nothing if context is not available', () => {
//             mockBaseRenderer.getContext.and.returnValue(null);

//             (service as unknown).drawDottedLine(from, to, false, Direction.Horizontal);

//             expect((service as unknown).drawDotsAlongLine).not.toHaveBeenCalled();
//         });

//         it('should handle errors', () => {
//             const testError = new Error('Test error');
//             (service as unknown).calculateCoordinates.and.throwError(testError);

//             expect(() => (service as unknown).drawDottedLine(from, to, false, Direction.Horizontal)).toThrowError(
//                 'Failed to draw dotted line: Test error',
//             );
//         });
//     });

//     describe('drawDot', () => {
//         it('should draw a filled and stroked circle at the specified position', () => {
//             const config = (service as unknown).config;

//             (service as unknown).drawDot(TEST_X, TEST_Y, TEST_RADIUS);

//             expect(mockContext.beginPath).toHaveBeenCalled();
//             expect(mockContext.arc).toHaveBeenCalledWith(TEST_X, TEST_Y, TEST_RADIUS, 0, config.fullCircle);

//             // Test for color value allowing for different representations
//             const fillStyle = String(mockContext.fillStyle).toLowerCase();
//             expect(fillStyle === 'white' || fillStyle === '#ffffff').toBeTrue();

//             expect(mockContext.fill).toHaveBeenCalled();
//             expect(mockContext.lineWidth).toBe(config.lineWidth);

//             // Test for color value allowing for different representations
//             const strokeStyle = String(mockContext.strokeStyle).toLowerCase();
//             expect(strokeStyle === 'black' || strokeStyle === '#000000').toBeTrue();

//             expect(mockContext.stroke).toHaveBeenCalled();
//         });

//         it('should do nothing if context is not available', () => {
//             mockBaseRenderer.getContext.and.returnValue(null);

//             (service as unknown).drawDot(TEST_X, TEST_Y, TEST_RADIUS);

//             expect(mockContext.beginPath).not.toHaveBeenCalled();
//         });
//     });

//     describe('drawInnerDot', () => {
//         it('should draw a smaller filled and stroked circle inside the specified position', () => {
//             const config = (service as unknown).config;
//             const innerRadius = TEST_RADIUS * config.innerDotRatio;

//             (service as unknown).drawInnerDot(TEST_X, TEST_Y, TEST_RADIUS);

//             expect(mockContext.beginPath).toHaveBeenCalled();
//             expect(mockContext.arc).toHaveBeenCalledWith(TEST_X, TEST_Y, innerRadius, 0, config.fullCircle);

//             // Test for color value allowing for different representations
//             const fillStyle = String(mockContext.fillStyle).toLowerCase();
//             expect(fillStyle === 'white' || fillStyle === '#ffffff').toBeTrue();

//             expect(mockContext.fill).toHaveBeenCalled();
//             expect(mockContext.lineWidth).toBe(config.lineWidth);

//             // Test for color value allowing for different representations
//             const strokeStyle = String(mockContext.strokeStyle).toLowerCase();
//             expect(strokeStyle === 'black' || strokeStyle === '#000000').toBeTrue();

//             expect(mockContext.stroke).toHaveBeenCalled();
//         });

//         it('should do nothing if context is not available', () => {
//             mockBaseRenderer.getContext.and.returnValue(null);

//             (service as unknown).drawInnerDot(TEST_X, TEST_Y, TEST_RADIUS);

//             expect(mockContext.beginPath).not.toHaveBeenCalled();
//         });
//     });

//     describe('isTurn', () => {
//         it('should return false if path is too short', () => {
//             const shortPath: Position[] = [
//                 { row: 0, col: 0 },
//                 { row: 0, col: 1 },
//             ];

//             expect((service as unknown).isTurn(shortPath, 0)).toBeFalse();
//             expect((service as unknown).isTurn(shortPath, 1)).toBeFalse();
//         });

//         it('should return false if checking first or last position', () => {
//             const path: Position[] = [
//                 { row: 0, col: 0 },
//                 { row: 0, col: 1 },
//                 { row: 1, col: 1 },
//             ];

//             expect((service as unknown).isTurn(path, 0)).toBeFalse();
//             expect((service as unknown).isTurn(path, 2)).toBeFalse();
//         });

//         it('should return true if there is a direction change at the given index', () => {
//             const path1: Position[] = [
//                 { row: 0, col: 0 },
//                 { row: 0, col: 1 },
//                 { row: 1, col: 1 },
//             ];

//             const path2: Position[] = [
//                 { row: 0, col: 0 },
//                 { row: 1, col: 0 },
//                 { row: 1, col: 1 },
//             ];

//             expect((service as unknown).isTurn(path1, 1)).toBeTrue();
//             expect((service as unknown).isTurn(path2, 1)).toBeTrue();
//         });

//         it('should return false if there is no direction change at the given index', () => {
//             const horizontalPath: Position[] = [
//                 { row: 0, col: 0 },
//                 { row: 0, col: 1 },
//                 { row: 0, col: 2 },
//             ];

//             const verticalPath: Position[] = [
//                 { row: 0, col: 0 },
//                 { row: 1, col: 0 },
//                 { row: 2, col: 0 },
//             ];

//             expect((service as unknown).isTurn(horizontalPath, 1)).toBeFalse();
//             expect((service as unknown).isTurn(verticalPath, 1)).toBeFalse();
//         });
//     });
// });
