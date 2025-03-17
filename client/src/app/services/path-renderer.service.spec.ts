// /* eslint-disable max-lines */
// import { NgZone } from '@angular/core';
// import { TestBed } from '@angular/core/testing';
// import { DEFAULT_PATH_RENDER_OPTIONS, HIDDEN_STYLE_VALUE } from '@app/constants/canvas-core.constants';
// import { Direction } from '@app/constants/canvas-renderers.constants';
// import { Position } from '@app/interfaces/game.interface';
// import { BoardStateService } from '@app/services/board-state.service';
// import { BehaviorSubject, Subject } from 'rxjs';
// import { BaseRenderer } from './base-renderer.service';
// import { PathRendererService } from './path-renderer.service';

// describe('PathRendererService', () => {
//     let service: PathRendererService;
//     let boardServiceMock: jasmine.SpyObj<BoardStateService>;
//     let baseRendererMock: jasmine.SpyObj<BaseRenderer>;
//     let ngZoneMock: jasmine.SpyObj<NgZone>;
//     let canvasMock: HTMLCanvasElement;
//     let contextMock: jasmine.SpyObj<CanvasRenderingContext2D>;
//     let destroySubject: Subject<void>;

//     beforeEach(() => {
//         destroySubject = new Subject<void>();
//         contextMock = jasmine.createSpyObj('CanvasRenderingContext2D', ['beginPath', 'arc', 'fill', 'stroke', 'moveTo', 'lineTo']);
//         contextMock.fillStyle = '';
//         contextMock.strokeStyle = '';
//         contextMock.lineWidth = 0;

//         canvasMock = document.createElement('canvas');

//         boardServiceMock = jasmine.createSpyObj('BoardStateService', ['getTileAt']);

//         baseRendererMock = jasmine.createSpyObj('BaseRenderer', [
//             'initializeCanvas',
//             'destroy',
//             'validateInitialization',
//             'getContext',
//             'clearCanvas',
//             'getDestroySubject',
//         ]);
//         baseRendererMock.canvas = canvasMock;
//         baseRendererMock.cellSize = 50;
//         baseRendererMock.getContext.and.returnValue(contextMock);
//         baseRendererMock.getDestroySubject.and.returnValue(destroySubject);

//         ngZoneMock = jasmine.createSpyObj('NgZone', ['runOutsideAngular']);
//         ngZoneMock.runOutsideAngular.and.callFake((fn) => fn());

//         TestBed.configureTestingModule({
//             providers: [PathRendererService, { provide: BoardStateService, useValue: boardServiceMock }, { provide: NgZone, useValue: ngZoneMock }],
//         });

//         service = TestBed.inject(PathRendererService);
//         // Replace the BaseRenderer instance created in the constructor with our mock
//         (service as unknown).baseRenderer = baseRendererMock;
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('constructor', () => {
//         it('should initialize properties', () => {
//             expect((service as unknown).config).toBeDefined();
//             expect((service as unknown).pathState$).toBeInstanceOf(BehaviorSubject);
//             expect((service as unknown).cancelOperation$).toBeInstanceOf(Subject);
//             expect((service as unknown).baseRenderer).toBeTruthy();
//         });
//     });

//     describe('get canvas', () => {
//         it('should return the canvas from baseRenderer', () => {
//             expect(service.canvas).toBe(canvasMock);
//         });
//     });

//     describe('get cellSize', () => {
//         it('should return the cellSize from baseRenderer', () => {
//             expect(service.cellSize).toBe(50);
//         });
//     });

//     describe('ngOnDestroy', () => {
//         it('should clean up subscriptions and subjects', () => {
//             const subscriptionMock = jasmine.createSpyObj('Subscription', ['unsubscribe']);
//             (service as unknown).operationSubscription = subscriptionMock;

//             const cancelNextSpy = spyOn((service as unknown).cancelOperation$, 'next');
//             const cancelCompleteSpy = spyOn((service as unknown).cancelOperation$, 'complete');
//             const pathCompleteSpy = spyOn((service as unknown).pathState$, 'complete');

//             service.ngOnDestroy();

//             expect(subscriptionMock.unsubscribe).toHaveBeenCalled();
//             expect(cancelNextSpy).toHaveBeenCalled();
//             expect(cancelCompleteSpy).toHaveBeenCalled();
//             expect(pathCompleteSpy).toHaveBeenCalled();
//             expect(baseRendererMock.destroy).toHaveBeenCalled();
//         });

//         it('should handle case when operationSubscription is undefined', () => {
//             (service as unknown).operationSubscription = undefined;

//             expect(() => service.ngOnDestroy()).not.toThrow();
//         });
//     });

//     describe('initializeCanvas', () => {
//         it('should call baseRenderer.initializeCanvas with parameters', () => {
//             const canvas = document.createElement('canvas');
//             const zIndex = 5;
//             const pointerEvents = HIDDEN_STYLE_VALUE;

//             service.initializeCanvas(canvas, zIndex, pointerEvents);

//             expect(baseRendererMock.initializeCanvas).toHaveBeenCalledWith(canvas, zIndex, pointerEvents);
//         });
//     });

//     describe('update', () => {
//         let validPath: Position[];

//         beforeEach(() => {
//             validPath = [
//                 { row: 0, col: 0 },
//                 { row: 0, col: 1 },
//                 { row: 1, col: 1 },
//             ];
//         });

//         it('should successfully update with valid path', async () => {
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             spyOn(service as any, 'validateAndPrepare').and.resolveTo();
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             spyOn(service as any, 'isValidPath').and.returnValue(true);
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             spyOn(service as any, 'executePathUpdate').and.resolveTo();

//             await service.update(validPath);

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).validateAndPrepare).toHaveBeenCalled();
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).isValidPath).toHaveBeenCalledWith(validPath);
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).executePathUpdate).toHaveBeenCalledWith(validPath, DEFAULT_PATH_RENDER_OPTIONS);
//         });

//         it('should exit early if path is not valid', async () => {
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             spyOn(service as any, 'validateAndPrepare').and.resolveTo();
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             spyOn(service as any, 'isValidPath').and.returnValue(false);
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             const executePathUpdateSpy = spyOn(service as any, 'executePathUpdate');

//             await service.update(validPath);

//             expect(executePathUpdateSpy).not.toHaveBeenCalled();
//         });

//         it('should use custom options if provided', async () => {
//             const customOptions = { clearBeforeDraw: false };
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             spyOn(service as any, 'validateAndPrepare').and.resolveTo();
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             spyOn(service as any, 'isValidPath').and.returnValue(true);
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             spyOn(service as any, 'executePathUpdate').and.resolveTo();

//             await service.update(validPath, customOptions);

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).executePathUpdate).toHaveBeenCalledWith(validPath, customOptions);
//         });

//         it('should handle errors during update', async () => {
//             const error = new Error('Test error');
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             spyOn(service as any, 'validateAndPrepare').and.rejectWith(error);

//             await expectAsync(service.update(validPath)).toBeRejectedWithError(/Path update failed/);
//         });
//     });

//     describe('validateAndPrepare', () => {
//         it('should call baseRenderer.validateInitialization', async () => {
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             await (service as any).validateAndPrepare();

//             expect(baseRendererMock.validateInitialization).toHaveBeenCalled();
//         });

//         it('should throw error if context is not available', async () => {
//             baseRendererMock.getContext.and.returnValue(null);

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             await expectAsync((service as any).validateAndPrepare()).toBeRejectedWithError('Canvas context or canvas not available');
//         });

//         it('should throw error if canvas is not available', async () => {
//             baseRendererMock.canvas = null;

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             await expectAsync((service as any).validateAndPrepare()).toBeRejectedWithError('Canvas context or canvas not available');
//         });
//     });

//     describe('isValidPath', () => {
//         it('should return true for valid path with 2 or more positions', () => {
//             const validPath = [
//                 { row: 0, col: 0 },
//                 { row: 0, col: 1 },
//             ];

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).isValidPath(validPath)).toBeTrue();
//         });

//         it('should return false for path with less than 2 positions', () => {
//             const invalidPath = [{ row: 0, col: 0 }];

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).isValidPath(invalidPath)).toBeFalse();
//         });

//         it('should return false for empty path', () => {
//             const emptyPath: Position[] = [];

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).isValidPath(emptyPath)).toBeFalse();
//         });
//     });

//     describe('executePathUpdate', () => {
//         it('should reset current operation and perform path rendering', async () => {
//             const path = [
//                 { row: 0, col: 0 },
//                 { row: 0, col: 1 },
//             ];
//             const options = { clearBeforeDraw: true };

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             spyOn(service as any, 'resetCurrentOperation');
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             spyOn(service as any, 'performPathRendering').and.resolveTo();

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             await (service as any).executePathUpdate(path, options);

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).resetCurrentOperation).toHaveBeenCalled();
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).performPathRendering).toHaveBeenCalledWith(path, options);
//         });
//     });

//     describe('resetCurrentOperation', () => {
//         it('should call next on cancelOperation$ and unsubscribe if operationSubscription exists', () => {
//             const subscriptionMock = jasmine.createSpyObj('Subscription', ['unsubscribe']);
//             (service as unknown).operationSubscription = subscriptionMock;
//             const cancelNextSpy = spyOn((service as unknown).cancelOperation$, 'next');

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             (service as any).resetCurrentOperation();

//             expect(cancelNextSpy).toHaveBeenCalled();
//             expect(subscriptionMock.unsubscribe).toHaveBeenCalled();
//         });

//         it('should handle case when operationSubscription is undefined', () => {
//             (service as unknown).operationSubscription = undefined;
//             const cancelNextSpy = spyOn((service as unknown).cancelOperation$, 'next');

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect(() => (service as any).resetCurrentOperation()).not.toThrow();
//             expect(cancelNextSpy).toHaveBeenCalled();
//         });
//     });

//     describe('performPathRendering', () => {
//         it('should clear canvas if clearBeforeDraw is true', async () => {
//             const path = [
//                 { row: 0, col: 0 },
//                 { row: 0, col: 1 },
//             ];
//             const options = { clearBeforeDraw: true };

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             spyOn(service as any, 'createRenderingPromise').and.resolveTo();
//             const pathStateSpy = spyOn((service as unknown).pathState$, 'next');

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             await (service as any).performPathRendering(path, options);

//             expect(baseRendererMock.clearCanvas).toHaveBeenCalled();
//             expect(pathStateSpy).toHaveBeenCalledWith(path);
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).createRenderingPromise).toHaveBeenCalledWith(path);
//         });

//         it('should not clear canvas if clearBeforeDraw is false', async () => {
//             const path = [
//                 { row: 0, col: 0 },
//                 { row: 0, col: 1 },
//             ];
//             const options = { clearBeforeDraw: false };

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             spyOn(service as any, 'createRenderingPromise').and.resolveTo();

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             await (service as any).performPathRendering(path, options);

//             expect(baseRendererMock.clearCanvas).not.toHaveBeenCalled();
//         });
//     });

//     describe('createRenderingPromise', () => {
//         it('should create observable and subscribe to it', async () => {
//             const path = [
//                 { row: 0, col: 0 },
//                 { row: 0, col: 1 },
//             ];

//             const observableSpy = jasmine.createSpyObj('Observable', ['pipe', 'subscribe']);
//             observableSpy.pipe.and.returnValue(observableSpy);

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             spyOn(service as any, 'createPathRenderObservable').and.returnValue(observableSpy);

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             const promise = (service as any).createRenderingPromise(path);

//             await expectAsync(promise).toBeResolved();
//             expect(ngZoneMock.runOutsideAngular).toHaveBeenCalled();
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).createPathRenderObservable).toHaveBeenCalledWith(path);
//             expect(observableSpy.pipe).toHaveBeenCalled();
//             expect(observableSpy.subscribe).toHaveBeenCalled();
//         });

//         it('should handle errors in observable', async () => {
//             const path = [
//                 { row: 0, col: 0 },
//                 { row: 0, col: 1 },
//             ];

//             const error = new Error('Test error');

//             ngZoneMock.runOutsideAngular.and.callFake((fn) => {
//                 (service as unknown).operationSubscription = {
//                     unsubscribe: jasmine.createSpy('unsubscribe'),
//                 };

//                 const subscriber = fn();
//                 subscriber.error(error);
//                 return subscriber;
//             });

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             spyOn(service as any, 'createPathRenderObservable').and.returnValue({
//                 pipe: () => ({
//                     subscribe: (options: unknown) => {
//                         options.error(error);
//                     },
//                 }),
//             });

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             const promise = (service as any).createRenderingPromise(path);

//             await expectAsync(promise).toBeRejected();
//         });
//     });

//     describe('wrapError', () => {
//         it('should return the original error if it is Error instance', () => {
//             const error = new Error('Test error');

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             const result = (service as any).wrapError(error);

//             expect(result).toBe(error);
//         });

//         it('should create new Error if input is not Error instance', () => {
//             const errorObj = { message: 'Test error' };

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             const result = (service as any).wrapError(errorObj);

//             expect(result).toBeInstanceOf(Error);
//             expect(result.message).toEqual(JSON.stringify(errorObj, null, 2));
//         });
//     });

//     describe('handleUpdateError', () => {
//         it('should throw error with message for Error instance', () => {
//             const error = new Error('Test error');

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect(() => (service as any).handleUpdateError(error)).toThrowError('Path update failed: Test error');
//         });

//         it('should throw error with stringified message for non-Error instance', () => {
//             const errorObj = { message: 'Test error' };

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect(() => (service as any).handleUpdateError(errorObj)).toThrowError(`Path update failed: ${JSON.stringify(errorObj, null, 2)}`);
//         });
//     });

//     describe('createPathRenderObservable', () => {
//         it('should create observable that draws the path and completes', (done) => {
//             const path = [
//                 { row: 0, col: 0 },
//                 { row: 0, col: 1 },
//             ];

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             spyOn(service as any, 'drawDottedPath');

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             const observable = (service as any).createPathRenderObservable(path);

//             observable.subscribe({
//                 next: () => {
//                     // eslint-disable-next-line @typescript-eslint/no-explicit-any
//                     expect((service as any).drawDottedPath).toHaveBeenCalledWith(path);
//                 },
//                 complete: () => {
//                     done();
//                 },
//             });
//         });

//         it('should emit error if drawDottedPath throws', (done) => {
//             const path = [
//                 { row: 0, col: 0 },
//                 { row: 0, col: 1 },
//             ];

//             const error = new Error('Test error');
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             spyOn(service as any, 'drawDottedPath').and.throwError(error);

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             const observable = (service as any).createPathRenderObservable(path);

//             observable.subscribe({
//                 error: (err) => {
//                     expect(err).toBe(error);
//                     done();
//                 },
//             });
//         });
//     });

//     describe('drawDottedPath', () => {
//         let path: Position[];

//         beforeEach(() => {
//             path = [
//                 { row: 0, col: 0 },
//                 { row: 0, col: 1 },
//                 { row: 1, col: 1 },
//             ];

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             spyOn(service as any, 'isTurn').and.returnValue(false);
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             spyOn(service as any, 'drawDottedLine');
//         });

//         it('should draw lines between each consecutive pair of positions', () => {
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             (service as any).drawDottedPath(path);

//             // Two lines for a path with three positions
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).drawDottedLine).toHaveBeenCalledTimes(2);
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).drawDottedLine).toHaveBeenCalledWith(path[0], path[1], false, Direction.Horizontal);
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).drawDottedLine).toHaveBeenCalledWith(path[1], path[2], false, Direction.Vertical);
//         });

//         it('should handle turns in the path', () => {
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             (service as any).isTurn.and.returnValue(true);

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             (service as any).drawDottedPath(path);

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).drawDottedLine).toHaveBeenCalledWith(path[0], path[1], true, Direction.Horizontal);
//         });

//         it('should do nothing if path is too short', () => {
//             const shortPath = [{ row: 0, col: 0 }];

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             (service as any).drawDottedPath(shortPath);

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).drawDottedLine).not.toHaveBeenCalled();
//         });

//         it('should do nothing if context or canvas is not available', () => {
//             baseRendererMock.getContext.and.returnValue(null);

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             (service as any).drawDottedPath(path);

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).drawDottedLine).not.toHaveBeenCalled();
//         });

//         it('should handle errors during drawing', () => {
//             const error = new Error('Drawing error');
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             (service as any).drawDottedLine.and.throwError(error);

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect(() => (service as any).drawDottedPath(path)).toThrowError(/Failed to draw dotted path/);
//         });
//     });

//     describe('calculateCoordinates', () => {
//         it('should calculate canvas coordinates for a given position', () => {
//             const position = { row: 2, col: 3 };
//             const cellSize = 50;
//             const config = (service as unknown).config;

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             const result = (service as any).calculateCoordinates(position);

//             expect(result.x).toBe((position.col + config.half) * cellSize);
//             expect(result.y).toBe((position.row + config.half) * cellSize);
//         });
//     });

//     describe('calculateLineParameters', () => {
//         it('should calculate line parameters for horizontal line', () => {
//             const start = { x: 25, y: 25 };
//             const end = { x: 75, y: 25 };
//             const config = (service as unknown).config;

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             const result = (service as any).calculateLineParameters(start, end);

//             expect(result.dx).toBe(50);
//             expect(result.dy).toBe(0);
//             expect(result.distance).toBe(50);
//             expect(result.dotCount).toBe(Math.floor(50 / config.dotSpacing));
//         });

//         it('should calculate line parameters for vertical line', () => {
//             const start = { x: 25, y: 25 };
//             const end = { x: 25, y: 75 };
//             const config = (service as unknown).config;

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             const result = (service as any).calculateLineParameters(start, end);

//             expect(result.dx).toBe(0);
//             expect(result.dy).toBe(50);
//             expect(result.distance).toBe(50);
//             expect(result.dotCount).toBe(Math.floor(50 / config.dotSpacing));
//         });

//         it('should calculate line parameters for diagonal line', () => {
//             const start = { x: 25, y: 25 };
//             const end = { x: 75, y: 75 };
//             const config = (service as unknown).config;

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             const result = (service as any).calculateLineParameters(start, end);

//             expect(result.dx).toBe(50);
//             expect(result.dy).toBe(50);
//             expect(result.distance).toBe(Math.sqrt(50 * 50 + 50 * 50));
//             expect(result.dotCount).toBe(Math.floor(Math.sqrt(50 * 50 + 50 * 50) / config.dotSpacing));
//         });
//     });

//     describe('drawDotsAlongLine', () => {
//         let start: { x: number; y: number };
//         let params: { dx: number; dy: number; distance: number; dotCount: number };

//         beforeEach(() => {
//             start = { x: 25, y: 25 };
//             params = { dx: 50, dy: 0, distance: 50, dotCount: 5 };

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             spyOn(service as any, 'drawDot');
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             spyOn(service as any, 'drawInnerDot');
//         });

//         it('should draw dots along horizontal line', () => {
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             (service as any).drawDotsAlongLine(start, params, 5, Direction.Horizontal);

//             // 6 dots (0 to 5)
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).drawDot).toHaveBeenCalledTimes(6);
//             // Inner dots at start and end for horizontal line
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).drawInnerDot).toHaveBeenCalledTimes(2);
//         });

//         it('should draw dots along vertical line', () => {
//             params = { dx: 0, dy: 50, distance: 50, dotCount: 5 };

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             (service as any).drawDotsAlongLine(start, params, 5, Direction.Vertical);

//             // 6 dots (0 to 5)
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).drawDot).toHaveBeenCalledTimes(6);
//             // No inner dots for vertical line
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).drawInnerDot).not.toHaveBeenCalled();
//         });

//         it('should handle single-point line (dotCount = 0)', () => {
//             params = { dx: 0, dy: 0, distance: 0, dotCount: 0 };

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             (service as any).drawDotsAlongLine(start, params, 5, Direction.Horizontal);

//             // Only one dot since t = 0
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).drawDot).toHaveBeenCalledTimes(1);
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).drawDot).toHaveBeenCalledWith(start.x, start.y, 5);
//             // Inner dot for endpoint
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).drawInnerDot).toHaveBeenCalledTimes(1);
//         });
//     });

//     describe('drawDottedLine', () => {
//         beforeEach(() => {
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             spyOn(service as any, 'calculateCoordinates').and.returnValue({ x: 25, y: 25 });
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             spyOn(service as any, 'calculateLineParameters').and.returnValue({
//                 dx: 50,
//                 dy: 0,
//                 distance: 50,
//                 dotCount: 5,
//             });
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             spyOn(service as any, 'drawDotsAlongLine');
//         });

//         it('should calculate coordinates and parameters and draw dots along line', () => {
//             const from = { row: 0, col: 0 };
//             const to = { row: 0, col: 1 };
//             const isTurn = false;
//             const direction = Direction.Horizontal;

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             (service as any).drawDottedLine(from, to, isTurn, direction);

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).calculateCoordinates).toHaveBeenCalledTimes(2);
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).calculateLineParameters).toHaveBeenCalled();
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).drawDotsAlongLine).toHaveBeenCalled();
//         });

//         it('should use turn dot radius for turns', () => {
//             const from = { row: 0, col: 0 };
//             const to = { row: 0, col: 1 };
//             const isTurn = true;
//             const direction = Direction.Horizontal;
//             const config = (service as unknown).config;

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             (service as any).drawDottedLine(from, to, isTurn, direction);

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).drawDotsAlongLine).toHaveBeenCalledWith(
//                 jasmine.any(Object),
//                 jasmine.any(Object),
//                 config.turnDotRadius,
//                 direction,
//             );
//         });

//         it('should use regular dot radius for non-turns', () => {
//             const from = { row: 0, col: 0 };
//             const to = { row: 0, col: 1 };
//             const isTurn = false;
//             const direction = Direction.Horizontal;
//             const config = (service as unknown).config;

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             (service as any).drawDottedLine(from, to, isTurn, direction);

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).drawDotsAlongLine).toHaveBeenCalledWith(jasmine.any(Object), jasmine.any(Object), config.dotRadius, direction);
//         });

//         it('should do nothing if context is not available', () => {
//             baseRendererMock.getContext.and.returnValue(null);

//             const from = { row: 0, col: 0 };
//             const to = { row: 0, col: 1 };

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             (service as any).drawDottedLine(from, to, false, Direction.Horizontal);

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).drawDotsAlongLine).not.toHaveBeenCalled();
//         });

//         it('should handle errors during drawing', () => {
//             const error = new Error('Drawing error');
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             (service as any).calculateCoordinates.and.throwError(error);

//             const from = { row: 0, col: 0 };
//             const to = { row: 0, col: 1 };

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect(() => (service as any).drawDottedLine(from, to, false, Direction.Horizontal)).toThrowError(/Failed to draw dotted line/);
//         });
//     });

//     describe('drawDot', () => {
//         it('should draw a circle with fill and stroke', () => {
//             const x = 25;
//             const y = 25;
//             const radius = 5;
//             const config = (service as unknown).config;

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             (service as any).drawDot(x, y, radius);

//             expect(contextMock.beginPath).toHaveBeenCalled();
//             expect(contextMock.arc).toHaveBeenCalledWith(x, y, radius, 0, config.fullCircle);
//             expect(contextMock.fillStyle).toBe(config.fillColor);
//             expect(contextMock.fill).toHaveBeenCalled();
//             expect(contextMock.lineWidth).toBe(config.lineWidth);
//             expect(contextMock.strokeStyle).toBe(config.strokeColor);
//             expect(contextMock.stroke).toHaveBeenCalled();
//         });

//         it('should do nothing if context is not available', () => {
//             baseRendererMock.getContext.and.returnValue(null);

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             (service as any).drawDot(25, 25, 5);

//             expect(contextMock.beginPath).not.toHaveBeenCalled();
//         });
//     });

//     describe('drawInnerDot', () => {
//         it('should draw smaller circle inside outer circle', () => {
//             const x = 25;
//             const y = 25;
//             const outerRadius = 5;
//             const config = (service as unknown).config;
//             const innerRadius = outerRadius * config.innerDotRatio;

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             (service as any).drawInnerDot(x, y, outerRadius);

//             expect(contextMock.beginPath).toHaveBeenCalled();
//             expect(contextMock.arc).toHaveBeenCalledWith(x, y, innerRadius, 0, config.fullCircle);
//             expect(contextMock.fillStyle).toBe(config.fillColor);
//             expect(contextMock.fill).toHaveBeenCalled();
//             expect(contextMock.lineWidth).toBe(config.lineWidth);
//             expect(contextMock.strokeStyle).toBe(config.strokeColor);
//             expect(contextMock.stroke).toHaveBeenCalled();
//         });

//         it('should do nothing if context is not available', () => {
//             baseRendererMock.getContext.and.returnValue(null);

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             (service as any).drawInnerDot(25, 25, 5);

//             expect(contextMock.beginPath).not.toHaveBeenCalled();
//         });
//     });

//     describe('isTurn', () => {
//         it('should return false if path length is less than minimum turn path length', () => {
//             const path = [
//                 { row: 0, col: 0 },
//                 { row: 0, col: 1 },
//             ];

//             // Set minTurnPathLength to a higher value
//             (service as unknown).config.minTurnPathLength = 3;

//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).isTurn(path, 0)).toBeFalse();
//         });

//         it('should return false for first or last position in path', () => {
//             const path = [
//                 { row: 0, col: 0 },
//                 { row: 0, col: 1 },
//                 { row: 1, col: 1 },
//             ];

//             // Set minTurnPathLength to a lower value
//             (service as unknown).config.minTurnPathLength = 3;

//             // First position
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).isTurn(path, 0)).toBeFalse();

//             // Last position
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).isTurn(path, 2)).toBeFalse();
//         });

//         it('should return true for horizontal to vertical direction change', () => {
//             const path = [
//                 { row: 0, col: 0 },
//                 { row: 0, col: 1 }, // horizontal movement from index 0
//                 { row: 1, col: 1 }, // vertical movement to index 2
//             ];

//             // Set minTurnPathLength to a lower value
//             (service as unknown).config.minTurnPathLength = 3;

//             // Middle position (index 1) is a turn
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).isTurn(path, 1)).toBeTrue();
//         });

//         it('should return true for vertical to horizontal direction change', () => {
//             const path = [
//                 { row: 0, col: 0 },
//                 { row: 1, col: 0 }, // vertical movement from index 0
//                 { row: 1, col: 1 }, // horizontal movement to index 2
//             ];

//             // Set minTurnPathLength to a lower value
//             (service as unknown).config.minTurnPathLength = 3;

//             // Middle position (index 1) is a turn
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).isTurn(path, 1)).toBeTrue();
//         });

//         it('should return false if there is no direction change', () => {
//             const path = [
//                 { row: 0, col: 0 },
//                 { row: 0, col: 1 }, // horizontal movement from index 0
//                 { row: 0, col: 2 }, // still horizontal movement to index 2
//             ];

//             // Set minTurnPathLength to a lower value
//             (service as unknown).config.minTurnPathLength = 3;

//             // Middle position (index 1) is not a turn
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             expect((service as any).isTurn(path, 1)).toBeFalse();
//         });
//     });
// });
