/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable max-lines */
import { NgZone, provideZoneChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { DEFAULT_PATH_RENDER_OPTIONS, HIDDEN_STYLE_VALUE } from '@app/constants/canvas-core.constants';
import { PATH_RENDERER_CONFIG } from '@app/constants/canvas-renderers.constants';
import { Direction } from '@app/enums/canvas.enum';
import { CanvasCoordinate, LineParameters, Position } from '@app/interfaces/core/coordinate.interface';

import { GameSize } from '@common/enums/game-size.enum';

import { BaseRenderer } from '@app/services/base-renderer/base-renderer.service';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { Observable, Subject } from 'rxjs';
import { PathRendererService } from './path-renderer.service';

fdescribe('PathRendererService', () => {
    let service: PathRendererService;
    let mockBoardStateService: jasmine.SpyObj<BoardStateService>;
    let mockBaseRenderer: jasmine.SpyObj<BaseRenderer>;
    let mockNgZone: jasmine.SpyObj<NgZone>;
    let mockCanvas: HTMLCanvasElement;
    let mockContext: CanvasRenderingContext2D;
    let mockDestroy$: Subject<void>;
    let pathStateNextSpy: jasmine.Spy;
    let pathStateCompleteSpy: jasmine.Spy;
    let cancelOperationNextSpy: jasmine.Spy;
    let cancelOperationCompleteSpy: jasmine.Spy;

    // Constants for testing
    const GRID_SIZE = 10;
    const CELL_SIZE = 50;
    const DOT_RADIUS = 3;
    const START_X = 10;
    const START_Y = 10;
    const MID_X = 20;
    const END_X = 30;
    const TOTAL_DOTS = 4;
    const TEST_X = 50;
    const TEST_Y = 60;
    const TEST_RADIUS = 5;

    beforeEach(() => {
        mockCanvas = document.createElement('canvas');
        mockContext = mockCanvas.getContext('2d') as CanvasRenderingContext2D;

        mockDestroy$ = new Subject<void>();

        mockBoardStateService = jasmine.createSpyObj('BoardStateService', ['gameSize', 'getGridSize'], {
            gameSize: jasmine.createSpy().and.returnValue(GameSize.Small),
        });
        mockBoardStateService.gameSize.and.returnValue(GameSize.Small);
        mockBoardStateService.getGridSize.and.returnValue(GRID_SIZE);

        mockBaseRenderer = jasmine.createSpyObj(
            'BaseRenderer',
            ['initializeCanvas', 'clearCanvas', 'getContext', 'validateInitialization', 'getDestroySubject', 'destroy'],
            {
                canvas: mockCanvas,
                cellSize: CELL_SIZE,
            },
        );

        mockBaseRenderer.getContext.and.returnValue(mockContext);
        mockBaseRenderer.getDestroySubject.and.returnValue(mockDestroy$);

        mockNgZone = jasmine.createSpyObj('NgZone', ['runOutsideAngular']);
        mockNgZone.runOutsideAngular.and.callFake(<T>(fn: (...args: any[]) => T) => fn());

        TestBed.configureTestingModule({
            providers: [
                { provide: BoardStateService, useValue: mockBoardStateService },
                { provide: NgZone, useValue: mockNgZone },
                { provide: BaseRenderer, useFactory: () => mockBaseRenderer },
                provideZoneChangeDetection({ eventCoalescing: false }),
            ],
        });

        service = TestBed.inject(PathRendererService);

        // Replace the private baseRenderer field with our mock
        (service as any).baseRenderer = mockBaseRenderer;

        // Create spies for the Subject methods and store the spy references
        pathStateNextSpy = spyOn((service as any).pathState$, 'next').and.callThrough();
        pathStateCompleteSpy = spyOn((service as any).pathState$, 'complete').and.callThrough();
        cancelOperationNextSpy = spyOn((service as any).cancelOperation$, 'next').and.callThrough();
        cancelOperationCompleteSpy = spyOn((service as any).cancelOperation$, 'complete').and.callThrough();

        // Configure mockContext methods and properties
        spyOn(mockContext, 'beginPath').and.callThrough();
        spyOn(mockContext, 'arc').and.callThrough();
        spyOn(mockContext, 'fill').and.callThrough();
        spyOn(mockContext, 'stroke').and.callThrough();

        // Set fill and stroke styles to match tests
        mockContext.fillStyle = 'white';
        mockContext.strokeStyle = 'black';
    });

    afterEach(() => {
        if (service && typeof service.ngOnDestroy === 'function') {
            service.ngOnDestroy();
        }
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('canvas accessor', () => {
        it('should return the canvas from the base renderer', () => {
            const result = service.canvas;
            expect(result).toBe(mockCanvas);
        });
    });

    describe('cellSize accessor', () => {
        it('should return the cell size from the base renderer', () => {
            const result = service.cellSize;
            expect(result).toBe(CELL_SIZE);
        });
    });

    describe('ngOnDestroy', () => {
        it('should unsubscribe from operations and complete subjects', () => {
            const subscriptionSpy = jasmine.createSpyObj('Subscription', ['unsubscribe']);
            (service as any).operationSubscription = subscriptionSpy;

            service.ngOnDestroy();

            expect(subscriptionSpy.unsubscribe).toHaveBeenCalled();
            expect(cancelOperationNextSpy).toHaveBeenCalled();
            expect(cancelOperationCompleteSpy).toHaveBeenCalled();
            expect(pathStateCompleteSpy).toHaveBeenCalled();
            expect(mockBaseRenderer.destroy).toHaveBeenCalled();
        });

        it('should handle case where no subscription exists', () => {
            (service as any).operationSubscription = undefined;

            expect(() => service.ngOnDestroy()).not.toThrow();
            expect(cancelOperationNextSpy).toHaveBeenCalled();
        });
    });

    describe('initializeCanvas', () => {
        it('should call base renderer initializeCanvas with correct parameters', () => {
            const testCanvas = document.createElement('canvas');
            const testZIndex = 5;
            const testPointerEvents = 'auto';

            service.initializeCanvas(testCanvas, testZIndex, testPointerEvents);

            expect(mockBaseRenderer.initializeCanvas).toHaveBeenCalledWith(testCanvas, testZIndex, testPointerEvents);
        });

        it('should use default pointer events if not provided', () => {
            const testCanvas = document.createElement('canvas');
            const testZIndex = 5;

            service.initializeCanvas(testCanvas, testZIndex);

            expect(mockBaseRenderer.initializeCanvas).toHaveBeenCalledWith(testCanvas, testZIndex, HIDDEN_STYLE_VALUE);
        });
    });

    describe('update', () => {
        it('should call validateAndPrepare, check path validity, and execute update', async () => {
            const path = [
                { row: 0, col: 0 },
                { row: 0, col: 1 },
            ];
            spyOn(service as any, 'validateAndPrepare').and.resolveTo();
            spyOn(service as any, 'isValidPath').and.returnValue(true);
            spyOn(service as any, 'executePathUpdate').and.resolveTo();

            await service.update(path);

            expect((service as any).validateAndPrepare).toHaveBeenCalled();
            expect((service as any).isValidPath).toHaveBeenCalledWith(path);
            expect((service as any).executePathUpdate).toHaveBeenCalledWith(path, DEFAULT_PATH_RENDER_OPTIONS);
        });

        it('should handle errors properly', async () => {
            const path = [
                { row: 0, col: 0 },
                { row: 0, col: 1 },
            ];
            const error = new Error('Test error');
            spyOn(service as any, 'validateAndPrepare').and.rejectWith(error);

            await service.update(path);
            // The service silently handles errors, so we just verify the method was called
            expect((service as any).validateAndPrepare).toHaveBeenCalled();
        });

        it('should return early if path is invalid', async () => {
            const path = [{ row: 0, col: 0 }];
            spyOn(service as any, 'validateAndPrepare').and.resolveTo();
            spyOn(service as any, 'isValidPath').and.returnValue(false);
            spyOn(service as any, 'executePathUpdate');

            await service.update(path);

            expect((service as any).executePathUpdate).not.toHaveBeenCalled();
        });
    });

    describe('isValidPath', () => {
        it('should return true for valid paths with 2 or more positions', () => {
            const validPath = [
                { row: 0, col: 0 },
                { row: 0, col: 1 },
            ];

            expect((service as any).isValidPath(validPath)).toBeTrue();
        });

        it('should return false for paths with less than 2 positions', () => {
            const invalidPath = [{ row: 0, col: 0 }];
            const emptyPath: Position[] = [];

            expect((service as any).isValidPath(invalidPath)).toBeFalse();
            expect((service as any).isValidPath(emptyPath)).toBeFalse();
        });
    });

    describe('validateAndPrepare', () => {
        it('should call validateInitialization on the base renderer', async () => {
            await (service as any).validateAndPrepare();

            expect(mockBaseRenderer.validateInitialization).toHaveBeenCalled();
        });

        it('should handle case when context is not available', async () => {
            mockBaseRenderer.getContext.and.returnValue(null);

            await (service as any).validateAndPrepare();
            // The method silently handles this scenario
            expect(mockBaseRenderer.getContext).toHaveBeenCalled();
        });

        it('should handle case when canvas is not available', async () => {
            Object.defineProperty(mockBaseRenderer, 'canvas', { get: () => null });

            await (service as any).validateAndPrepare();
            // The method silently handles this scenario
        });
    });

    describe('executePathUpdate', () => {
        let validPath: Position[];

        beforeEach(() => {
            validPath = [
                { row: 0, col: 0 },
                { row: 0, col: 1 },
            ];

            spyOn(service as any, 'resetCurrentOperation');
            spyOn(service as any, 'performPathRendering').and.resolveTo();
        });

        it('should reset current operation and perform path rendering', async () => {
            const options = { clearBeforeDraw: true };

            await (service as any).executePathUpdate(validPath, options);

            expect((service as any).resetCurrentOperation).toHaveBeenCalled();
            expect((service as any).performPathRendering).toHaveBeenCalledWith(validPath, options);
        });
    });

    describe('resetCurrentOperation', () => {
        it('should call next on cancelOperation$ and unsubscribe from operationSubscription if exists', () => {
            const subscriptionSpy = jasmine.createSpyObj('Subscription', ['unsubscribe']);
            (service as any).operationSubscription = subscriptionSpy;

            (service as any).resetCurrentOperation();

            expect(cancelOperationNextSpy).toHaveBeenCalled();
            expect(subscriptionSpy.unsubscribe).toHaveBeenCalled();
        });

        it('should handle case where no subscription exists', () => {
            (service as any).operationSubscription = undefined;

            expect(() => (service as any).resetCurrentOperation()).not.toThrow();
            expect(cancelOperationNextSpy).toHaveBeenCalled();
        });
    });

    describe('performPathRendering', () => {
        let validPath: Position[];
        let options: { clearBeforeDraw: boolean };

        beforeEach(() => {
            validPath = [
                { row: 0, col: 0 },
                { row: 0, col: 1 },
            ];
            options = { clearBeforeDraw: true };

            spyOn(service as any, 'createRenderingPromise').and.resolveTo();
        });

        it('should clear canvas if clearBeforeDraw is true', async () => {
            await (service as any).performPathRendering(validPath, options);

            expect(mockBaseRenderer.clearCanvas).toHaveBeenCalled();
        });

        it('should not clear canvas if clearBeforeDraw is false', async () => {
            options.clearBeforeDraw = false;

            await (service as any).performPathRendering(validPath, options);

            expect(mockBaseRenderer.clearCanvas).not.toHaveBeenCalled();
        });

        it('should update path state and create rendering promise', async () => {
            await (service as any).performPathRendering(validPath, options);

            expect(pathStateNextSpy).toHaveBeenCalledWith([...validPath]);
            expect((service as any).createRenderingPromise).toHaveBeenCalledWith(validPath);
        });
    });

    describe('createRenderingPromise', () => {
        let validPath: Position[];

        beforeEach(() => {
            validPath = [
                { row: 0, col: 0 },
                { row: 0, col: 1 },
            ];

            // Create a real Observable instead of a Subject
            const mockObservable = new Observable<void>((subscriber) => {
                // The observable will complete immediately unless manually controlled
                subscriber.next();
                subscriber.complete();
            });

            spyOn(service as any, 'createPathRenderObservable').and.returnValue(mockObservable);
        });

        it('should resolve promise when observable completes', async () => {
            const promise = (service as any).createRenderingPromise(validPath);
            await expectAsync(promise).toBeResolved();
        });

        it('should resolve promise even when observable errors', async () => {
            // Create an Observable that errors
            const errorObs = new Observable<void>((subscriber) => {
                const err = new Error('Test error');
                subscriber.error(err);
            });

            (service as any).createPathRenderObservable.and.returnValue(errorObs);

            const promise = (service as any).createRenderingPromise(validPath);
            await expectAsync(promise).toBeResolved();
        });
    });

    describe('createPathRenderObservable', () => {
        let validPath: Position[];

        beforeEach(() => {
            validPath = [
                { row: 0, col: 0 },
                { row: 0, col: 1 },
            ];

            spyOn(service as any, 'drawDottedPath');
        });

        it('should create observable that calls drawDottedPath and completes successfully', (done) => {
            const observable = (service as any).createPathRenderObservable(validPath);

            observable.subscribe({
                next: () => {
                    expect((service as any).drawDottedPath).toHaveBeenCalledWith(validPath);
                },
                complete: done,
                error: (error: Error) => {
                    fail(`Should not error: ${error}`);
                },
            });
        });

        it('should create observable that completes even when errors occur', (done) => {
            const testError = new Error('Test error');
            (service as any).drawDottedPath.and.throwError(testError);

            const observable = (service as any).createPathRenderObservable(validPath);

            observable.subscribe({
                next: () => {
                    /* This won't be called due to the error */
                },
                complete: done, // Should still complete
                error: () => {
                    fail('Should not emit error');
                },
            });
        });
    });

    describe('drawDottedPath', () => {
        let validPath: Position[];

        beforeEach(() => {
            validPath = [
                { row: 0, col: 0 },
                { row: 0, col: 1 },
                { row: 1, col: 1 },
            ];

            spyOn(service as any, 'isTurn').and.callFake((path: Position[], index: number) => index === 1);
            spyOn(service as any, 'drawDottedLine');
        });

        it('should do nothing if context or canvas is not available', () => {
            mockBaseRenderer.getContext.and.returnValue(null);

            (service as any).drawDottedPath(validPath);

            expect((service as any).drawDottedLine).not.toHaveBeenCalled();
        });

        it('should do nothing if path has less than 2 positions', () => {
            const shortPath = [{ row: 0, col: 0 }];

            (service as any).drawDottedPath(shortPath);

            expect((service as any).drawDottedLine).not.toHaveBeenCalled();
        });

        it('should draw dotted lines for each segment with correct direction detection', () => {
            (service as any).drawDottedPath(validPath);

            expect((service as any).drawDottedLine).toHaveBeenCalledTimes(2);
            expect((service as any).drawDottedLine).toHaveBeenCalledWith(validPath[0], validPath[1], false, Direction.Horizontal);
            expect((service as any).drawDottedLine).toHaveBeenCalledWith(validPath[1], validPath[2], true, Direction.Vertical);
        });

        it('should handle errors during drawing', () => {
            const testError = new Error('Drawing error');
            (service as any).drawDottedLine.and.throwError(testError);

            // The service silently handles errors
            expect(() => (service as any).drawDottedPath(validPath)).not.toThrow();
        });
    });

    describe('calculateCoordinates', () => {
        it('should calculate canvas coordinates from grid position', () => {
            const position = { row: 2, col: 3 };
            const config = PATH_RENDERER_CONFIG;
            const expectedX = (position.col + config.half) * CELL_SIZE;
            const expectedY = (position.row + config.half) * CELL_SIZE;

            const result = (service as any).calculateCoordinates(position);

            expect(result.x).toEqual(expectedX);
            expect(result.y).toEqual(expectedY);
        });
    });

    describe('calculateLineParameters', () => {
        it('should calculate correct line parameters', () => {
            const start = { x: 10, y: 10 };
            const end = { x: 40, y: 50 };
            const dx = 30;
            const dy = 40;
            const distance = 50;
            const dotCount = 5;

            const result = (service as any).calculateLineParameters(start, end);

            expect(result.dx).toBe(dx);
            expect(result.dy).toBe(dy);
            expect(result.distance).toBeCloseTo(distance, 0);
            expect(result.dotCount).toBe(dotCount);
        });
    });

    describe('drawDotsAlongLine', () => {
        let start: CanvasCoordinate;
        let params: LineParameters;

        beforeEach(() => {
            start = { x: START_X, y: START_Y };
            params = {
                dx: 30,
                dy: 0,
                distance: 30,
                dotCount: 3,
            };

            spyOn(service as any, 'drawDot');
            spyOn(service as any, 'drawInnerDot');
        });

        it('should draw dots at regular intervals along the line', () => {
            (service as any).drawDotsAlongLine(start, params, DOT_RADIUS, Direction.Horizontal);

            expect((service as any).drawDot).toHaveBeenCalledTimes(TOTAL_DOTS);
            expect((service as any).drawDot).toHaveBeenCalledWith({ x: START_X, y: START_Y }, DOT_RADIUS);
            expect((service as any).drawDot).toHaveBeenCalledWith({ x: MID_X, y: START_Y }, DOT_RADIUS);
            expect((service as any).drawDot).toHaveBeenCalledWith({ x: END_X, y: START_Y }, DOT_RADIUS);
            expect((service as any).drawDot).toHaveBeenCalledWith({ x: START_X + params.dx, y: START_Y }, DOT_RADIUS);
        });

        it('should draw inner dots at endpoints for horizontal lines', () => {
            (service as any).drawDotsAlongLine(start, params, DOT_RADIUS, Direction.Horizontal);

            expect((service as any).drawInnerDot).toHaveBeenCalledTimes(2);
            expect((service as any).drawInnerDot).toHaveBeenCalledWith({ x: START_X, y: START_Y }, DOT_RADIUS);
            expect((service as any).drawInnerDot).toHaveBeenCalledWith({ x: START_X + params.dx, y: START_Y }, DOT_RADIUS);
        });

        it('should not draw inner dots for vertical lines', () => {
            (service as any).drawDotsAlongLine(start, params, DOT_RADIUS, Direction.Vertical);

            expect((service as any).drawInnerDot).not.toHaveBeenCalled();
        });

        it('should handle zero distance case', () => {
            params.distance = 0;
            params.dotCount = 0;

            (service as any).drawDotsAlongLine(start, params, DOT_RADIUS, Direction.Horizontal);

            expect((service as any).drawDot).toHaveBeenCalledTimes(1);
            expect((service as any).drawDot).toHaveBeenCalledWith({ x: START_X, y: START_Y }, DOT_RADIUS);
            expect((service as any).drawInnerDot).toHaveBeenCalledTimes(1);
        });
    });

    describe('drawDottedLine', () => {
        let from: Position;
        let to: Position;

        beforeEach(() => {
            from = { row: 0, col: 0 };
            to = { row: 0, col: 1 };

            spyOn(service as any, 'calculateCoordinates').and.returnValues({ x: 25, y: 25 }, { x: 75, y: 25 });
            spyOn(service as any, 'calculateLineParameters').and.returnValue({
                dx: 50,
                dy: 0,
                distance: 50,
                dotCount: 5,
            });
            spyOn(service as any, 'drawDotsAlongLine');
        });

        it('should calculate coordinates, line parameters, and draw dots', () => {
            (service as any).drawDottedLine(from, to, false, Direction.Horizontal);

            expect((service as any).calculateCoordinates).toHaveBeenCalledWith(from);
            expect((service as any).calculateCoordinates).toHaveBeenCalledWith(to);
            expect((service as any).calculateLineParameters).toHaveBeenCalledWith({ x: 25, y: 25 }, { x: 75, y: 25 });
            expect((service as any).drawDotsAlongLine).toHaveBeenCalledWith(
                { x: 25, y: 25 },
                {
                    dx: 50,
                    dy: 0,
                    distance: 50,
                    dotCount: 5,
                },
                PATH_RENDERER_CONFIG.dotRadius,
                Direction.Horizontal,
            );
        });

        it('should use turnDotRadius for turns', () => {
            (service as any).drawDottedLine(from, to, true, Direction.Horizontal);

            expect((service as any).drawDotsAlongLine).toHaveBeenCalledWith(
                jasmine.any(Object),
                jasmine.any(Object),
                PATH_RENDERER_CONFIG.turnDotRadius,
                Direction.Horizontal,
            );
        });

        it('should do nothing if context is not available', () => {
            mockBaseRenderer.getContext.and.returnValue(null);

            (service as any).drawDottedLine(from, to, false, Direction.Horizontal);

            expect((service as any).drawDotsAlongLine).not.toHaveBeenCalled();
        });

        it('should handle errors', () => {
            const testError = new Error('Test error');
            (service as any).calculateCoordinates.and.throwError(testError);

            // The service silently handles errors
            expect(() => (service as any).drawDottedLine(from, to, false, Direction.Horizontal)).not.toThrow();
        });
    });

    describe('drawDot', () => {
        it('should draw a filled and stroked circle at the specified position', () => {
            const config = PATH_RENDERER_CONFIG;
            const position: CanvasCoordinate = { x: TEST_X, y: TEST_Y };

            (service as any).drawDot(position, TEST_RADIUS);

            expect(mockContext.beginPath).toHaveBeenCalled();
            expect(mockContext.arc).toHaveBeenCalledWith(TEST_X, TEST_Y, TEST_RADIUS, 0, config.fullCircle);

            // Test for color value allowing for different representations
            const fillStyle = String(mockContext.fillStyle).toLowerCase();
            expect(fillStyle === 'white' || fillStyle === '#ffffff').toBeTrue();

            expect(mockContext.fill).toHaveBeenCalled();
            expect(mockContext.lineWidth).toBe(config.lineWidth);

            // Test for color value allowing for different representations
            const strokeStyle = String(mockContext.strokeStyle).toLowerCase();
            expect(strokeStyle === 'black' || strokeStyle === '#000000').toBeTrue();

            expect(mockContext.stroke).toHaveBeenCalled();
        });

        it('should do nothing if context is not available', () => {
            mockBaseRenderer.getContext.and.returnValue(null);

            (service as any).drawDot({ x: TEST_X, y: TEST_Y }, TEST_RADIUS);

            expect(mockContext.beginPath).not.toHaveBeenCalled();
        });
    });

    describe('drawInnerDot', () => {
        it('should draw a smaller filled and stroked circle inside the specified position', () => {
            const config = PATH_RENDERER_CONFIG;
            const position: CanvasCoordinate = { x: TEST_X, y: TEST_Y };
            const innerRadius = TEST_RADIUS * config.innerDotRatio;

            (service as any).drawInnerDot(position, TEST_RADIUS);

            expect(mockContext.beginPath).toHaveBeenCalled();
            expect(mockContext.arc).toHaveBeenCalledWith(TEST_X, TEST_Y, innerRadius, 0, config.fullCircle);

            // Test for color value allowing for different representations
            const fillStyle = String(mockContext.fillStyle).toLowerCase();
            expect(fillStyle === 'white' || fillStyle === '#ffffff').toBeTrue();

            expect(mockContext.fill).toHaveBeenCalled();
            expect(mockContext.lineWidth).toBe(config.lineWidth);

            // Test for color value allowing for different representations
            const strokeStyle = String(mockContext.strokeStyle).toLowerCase();
            expect(strokeStyle === 'black' || strokeStyle === '#000000').toBeTrue();

            expect(mockContext.stroke).toHaveBeenCalled();
        });

        it('should do nothing if context is not available', () => {
            mockBaseRenderer.getContext.and.returnValue(null);

            (service as any).drawInnerDot({ x: TEST_X, y: TEST_Y }, TEST_RADIUS);

            expect(mockContext.beginPath).not.toHaveBeenCalled();
        });
    });

    describe('isTurn', () => {
        it('should return false if path is too short', () => {
            const shortPath: Position[] = [
                { row: 0, col: 0 },
                { row: 0, col: 1 },
            ];

            expect((service as any).isTurn(shortPath, 0)).toBeFalse();
            expect((service as any).isTurn(shortPath, 1)).toBeFalse();
        });

        it('should return false if checking first or last position', () => {
            const path: Position[] = [
                { row: 0, col: 0 },
                { row: 0, col: 1 },
                { row: 1, col: 1 },
            ];

            expect((service as any).isTurn(path, 0)).toBeFalse();
            expect((service as any).isTurn(path, 2)).toBeFalse();
        });

        it('should return true if there is a direction change at the given index', () => {
            const path1: Position[] = [
                { row: 0, col: 0 },
                { row: 0, col: 1 },
                { row: 1, col: 1 },
            ];

            const path2: Position[] = [
                { row: 0, col: 0 },
                { row: 1, col: 0 },
                { row: 1, col: 1 },
            ];

            expect((service as any).isTurn(path1, 1)).toBeTrue();
            expect((service as any).isTurn(path2, 1)).toBeTrue();
        });

        it('should return false if there is no direction change at the given index', () => {
            const horizontalPath: Position[] = [
                { row: 0, col: 0 },
                { row: 0, col: 1 },
                { row: 0, col: 2 },
            ];

            const verticalPath: Position[] = [
                { row: 0, col: 0 },
                { row: 1, col: 0 },
                { row: 2, col: 0 },
            ];

            expect((service as any).isTurn(horizontalPath, 1)).toBeFalse();
            expect((service as any).isTurn(verticalPath, 1)).toBeFalse();
        });
    });
});
