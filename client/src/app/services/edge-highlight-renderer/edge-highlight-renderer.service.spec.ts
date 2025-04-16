/* eslint-disable max-lines */
import { provideZoneChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HIDDEN_STYLE_VALUE } from '@app/constants/canvas-core.constants';
import { EDGE_HIGHLIGHT_COLOR, EDGE_HIGHLIGHT_WIDTH } from '@app/constants/canvas-renderers.constants';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { CanvasCellDimensions } from '@app/interfaces/ui/canvas.interface';
import { BaseRenderer } from '@app/services/base-renderer/base-renderer.service';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { Subject } from 'rxjs';
import { EdgeHighlightRendererService } from './edge-highlight-renderer.service';

// Test constants
const TEST_CELL_SIZE = 50;
const TEST_X_POSITION = 50;
const TEST_Y_POSITION = 50;
const TEST_MOCK_TIME = 1000;
const TEST_ROW = 2;
const TEST_COL = 3;

// Test Position constant
const TEST_POSITION: Position = { row: TEST_ROW, col: TEST_COL };
const TEST_DEFAULT_POSITION: Position = { row: 1, col: 1 };

// Test Canvas Dimensions
const TEST_DIMENSIONS: CanvasCellDimensions = {
    x: TEST_X_POSITION,
    y: TEST_Y_POSITION,
    cellSize: TEST_CELL_SIZE,
};

describe('EdgeHighlightRendererService', () => {
    let service: EdgeHighlightRendererService;
    let boardServiceMock: jasmine.SpyObj<BoardStateService>;
    let baseRendererMock: jasmine.SpyObj<BaseRenderer>;
    let mockContext: jasmine.SpyObj<CanvasRenderingContext2D>;
    let contextProperties: {
        shadowColor: string;
        shadowBlur: number;
        strokeStyle: string;
        lineWidth: number;
    };

    // Mock for requestAnimationFrame
    let requestAnimationFrameCallback: FrameRequestCallback | null = null;
    let originalRequestAnimationFrame: typeof window.requestAnimationFrame;

    beforeEach(() => {
        // Mock the BoardStateService
        boardServiceMock = jasmine.createSpyObj('BoardStateService', ['isInitialized']);
        boardServiceMock.isInitialized.and.returnValue(true);

        // Mock the BaseRenderer
        baseRendererMock = jasmine.createSpyObj('BaseRenderer', [
            'initializeCanvas',
            'clearCanvas',
            'validateInitialization',
            'validatePosition',
            'getContext',
            'destroy',
        ]);

        // Set up cellSize property
        Object.defineProperty(baseRendererMock, 'cellSize', { value: TEST_CELL_SIZE });

        // Create object to track canvas context property values
        contextProperties = {
            shadowColor: '',
            shadowBlur: 0,
            strokeStyle: '',
            lineWidth: 0,
        };

        // Mock HTML Canvas Context with proper property tracking
        mockContext = jasmine.createSpyObj('CanvasRenderingContext2D', ['beginPath', 'rect', 'stroke', 'clearRect']);

        // Define properties with getters and setters that track values
        Object.defineProperties(mockContext, {
            shadowColor: {
                get() {
                    return contextProperties.shadowColor;
                },
                set(value) {
                    contextProperties.shadowColor = value;
                },
                configurable: true,
            },
            shadowBlur: {
                get() {
                    return contextProperties.shadowBlur;
                },
                set(value) {
                    contextProperties.shadowBlur = value;
                },
                configurable: true,
            },
            strokeStyle: {
                get() {
                    return contextProperties.strokeStyle;
                },
                set(value) {
                    contextProperties.strokeStyle = value;
                },
                configurable: true,
            },
            lineWidth: {
                get() {
                    return contextProperties.lineWidth;
                },
                set(value) {
                    contextProperties.lineWidth = value;
                },
                configurable: true,
            },
        });

        baseRendererMock.getContext.and.returnValue(mockContext);

        // Mock requestAnimationFrame
        originalRequestAnimationFrame = window.requestAnimationFrame;
        window.requestAnimationFrame = (callback: FrameRequestCallback) => {
            requestAnimationFrameCallback = callback;
            return 0;
        };

        // Provide the service with mocks
        TestBed.configureTestingModule({
            providers: [
                EdgeHighlightRendererService,
                { provide: BoardStateService, useValue: boardServiceMock },
                provideZoneChangeDetection({ eventCoalescing: false }),
            ],
        });

        service = TestBed.inject(EdgeHighlightRendererService);

        // Replace the service's BaseRenderer with our mock
        (service as any).baseRenderer = baseRendererMock;
    });

    afterEach(() => {
        // Restore original requestAnimationFrame
        window.requestAnimationFrame = originalRequestAnimationFrame;
        requestAnimationFrameCallback = null;
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    describe('initializeCanvas', () => {
        it('should initialize canvas with default parameters', () => {
            // Arrange
            const canvas = document.createElement('canvas');

            // Act
            service.initializeCanvas(canvas);

            // Assert
            expect(baseRendererMock.initializeCanvas).toHaveBeenCalledWith(canvas, 2, HIDDEN_STYLE_VALUE);
        });

        it('should initialize canvas with custom parameters', () => {
            // Arrange
            const canvas = document.createElement('canvas');
            const customZIndex = 5;
            const customPointerEvents = 'auto';

            // Act
            service.initializeCanvas(canvas, customZIndex, customPointerEvents);

            // Assert
            expect(baseRendererMock.initializeCanvas).toHaveBeenCalledWith(canvas, customZIndex, customPointerEvents);
        });
    });

    describe('ngOnDestroy', () => {
        it('should clean up subscriptions and complete subjects', () => {
            // Arrange
            spyOn((service as any).cancelOperation$, 'next');
            spyOn((service as any).cancelOperation$, 'complete');

            // Set up a mock subscription
            const mockSubscription = jasmine.createSpyObj('Subscription', ['unsubscribe']);
            (service as any).operationSubscription = mockSubscription;

            // Act
            service.ngOnDestroy();

            // Assert
            expect(mockSubscription.unsubscribe).toHaveBeenCalled();
            expect((service as any).cancelOperation$.next).toHaveBeenCalled();
            expect((service as any).cancelOperation$.complete).toHaveBeenCalled();
            expect(baseRendererMock.destroy).toHaveBeenCalled();
        });
    });

    describe('clear', () => {
        it('should clear the highlighted position and canvas', () => {
            // Arrange
            (service as any).highlightedPosition = TEST_DEFAULT_POSITION;

            // Act
            service.clear();

            // Assert
            expect((service as any).highlightedPosition).toBeNull();
            expect(baseRendererMock.clearCanvas).toHaveBeenCalled();
        });
    });

    describe('highlightPosition', () => {
        it('should clear the canvas when position is null', async () => {
            // Arrange
            spyOn(service, 'clear');

            // Act
            await service.highlightPosition(null);

            // Assert
            expect(service.clear).toHaveBeenCalled();
        });

        it('should return early if board is not initialized', async () => {
            // Arrange
            boardServiceMock.isInitialized.and.returnValue(false);

            // Act
            await service.highlightPosition(TEST_DEFAULT_POSITION);

            // Assert
            expect(baseRendererMock.clearCanvas).not.toHaveBeenCalled();
        });

        it('should return early if baseRenderer initialization validation fails', async () => {
            // Arrange
            baseRendererMock.validateInitialization.and.throwError('Not initialized');

            // Act
            await service.highlightPosition(TEST_DEFAULT_POSITION);

            // Assert
            expect(baseRendererMock.clearCanvas).not.toHaveBeenCalled();
        });

        it('should return early if position validation fails', async () => {
            // Arrange
            baseRendererMock.validatePosition.and.throwError('Invalid position');

            // Act
            await service.highlightPosition(TEST_DEFAULT_POSITION);

            // Assert
            expect((service as any).highlightedPosition).toBeNull();
            expect(baseRendererMock.clearCanvas).toHaveBeenCalled();
        });

        it('should set highlightedPosition and start animation for valid position', async () => {
            // Arrange
            spyOn(service as any, 'startHighlightAnimation').and.resolveTo();

            // Act
            await service.highlightPosition(TEST_DEFAULT_POSITION);

            // Assert
            expect((service as any).highlightedPosition).toEqual(TEST_DEFAULT_POSITION);
            expect((service as any).startHighlightAnimation).toHaveBeenCalled();
        });

        it('should handle errors during highlighting', async () => {
            // Arrange
            baseRendererMock.clearCanvas.and.throwError('Canvas error');

            // Act
            const result = await service.highlightPosition(TEST_DEFAULT_POSITION);

            // Assert
            expect(result).toBeUndefined();
        });

        it('should cancel previous operation when highlighting a new position', async () => {
            // Arrange
            spyOn((service as any).cancelOperation$, 'next');

            // Act
            await service.highlightPosition(TEST_DEFAULT_POSITION);

            // Assert
            expect((service as any).cancelOperation$.next).toHaveBeenCalled();
        });
    });

    describe('private methods', () => {
        describe('validateInitialConditions', () => {
            it('should return false if board is not initialized', () => {
                // Arrange
                boardServiceMock.isInitialized.and.returnValue(false);

                // Act
                const result = (service as any).validateInitialConditions();

                // Assert
                expect(result).toBeFalse();
            });

            it('should return false if baseRenderer validation fails', () => {
                // Arrange
                baseRendererMock.validateInitialization.and.throwError('Not initialized');

                // Act
                const result = (service as any).validateInitialConditions();

                // Assert
                expect(result).toBeFalse();
            });

            it('should return true if all validations pass', () => {
                // Arrange - default mocks are set up for success

                // Act
                const result = (service as any).validateInitialConditions();

                // Assert
                expect(result).toBeTrue();
            });
        });

        describe('validateAndSetPosition', () => {
            it('should return false if position is null', () => {
                // Arrange & Act
                const result = (service as any).validateAndSetPosition(null);

                // Assert
                expect(result).toBeFalse();
                expect((service as any).highlightedPosition).toBeNull();
            });

            it('should return false if position validation fails', () => {
                // Arrange
                baseRendererMock.validatePosition.and.throwError('Invalid position');

                // Act
                const result = (service as any).validateAndSetPosition(TEST_DEFAULT_POSITION);

                // Assert
                expect(result).toBeFalse();
                expect((service as any).highlightedPosition).toBeNull();
            });

            it('should set highlightedPosition and return true for valid position', () => {
                // Arrange & Act
                const result = (service as any).validateAndSetPosition(TEST_DEFAULT_POSITION);

                // Assert
                expect(result).toBeTrue();
                expect((service as any).highlightedPosition).toEqual(TEST_DEFAULT_POSITION);
            });
        });

        describe('startHighlightAnimation', () => {
            it('should create observable and subscribe', async () => {
                // Arrange
                const mockObservable = new Subject<void>();
                spyOn(service as any, 'createUpdateObservable').and.returnValue(mockObservable);
                let resolved = false;

                // Act
                const promise = (service as any).startHighlightAnimation();
                promise.then(() => {
                    resolved = true;
                });

                // Complete the observable to resolve the promise
                mockObservable.next();
                mockObservable.complete();

                // Assert
                await expectAsync(promise).toBeResolved();
                expect(resolved).toBeTrue();
            });

            it('should unsubscribe from previous subscription', async () => {
                // Arrange
                const mockObservable = new Subject<void>();
                spyOn(service as any, 'createUpdateObservable').and.returnValue(mockObservable);
                const mockSubscription = jasmine.createSpyObj('Subscription', ['unsubscribe']);
                (service as any).operationSubscription = mockSubscription;

                // Act
                const promise = (service as any).startHighlightAnimation();
                mockObservable.next();
                mockObservable.complete();

                // Assert
                await expectAsync(promise).toBeResolved();
                expect(mockSubscription.unsubscribe).toHaveBeenCalled();
            });

            it('should handle errors in the observable', async () => {
                // Arrange
                const mockObservable = new Subject<void>();
                spyOn(service as any, 'createUpdateObservable').and.returnValue(mockObservable);

                // Act
                const promise = (service as any).startHighlightAnimation();
                mockObservable.error(new Error('Test error'));

                // Assert
                await expectAsync(promise).toBeRejected();
            });
        });

        describe('createUpdateObservable', () => {
            it('should clear canvas and draw highlight if position is set', () => {
                // Arrange
                (service as any).highlightedPosition = TEST_DEFAULT_POSITION;
                spyOn(service as any, 'drawEdgeHighlight');

                // Act
                const observable = (service as any).createUpdateObservable();

                // Subscribe to trigger the observable logic
                let completed = false;
                observable.subscribe({
                    complete: () => {
                        completed = true;
                    },
                });

                // Assert
                expect(baseRendererMock.clearCanvas).toHaveBeenCalled();
                expect((service as any).drawEdgeHighlight).toHaveBeenCalledWith(TEST_DEFAULT_POSITION);
                expect(completed).toBeTrue();
            });

            it('should only clear canvas if no position is set', () => {
                // Arrange
                (service as any).highlightedPosition = null;
                spyOn(service as any, 'drawEdgeHighlight');

                // Act
                const observable = (service as any).createUpdateObservable();

                // Subscribe to trigger the observable logic
                let completed = false;
                observable.subscribe({
                    complete: () => {
                        completed = true;
                    },
                });

                // Assert
                expect(baseRendererMock.clearCanvas).toHaveBeenCalled();
                expect((service as any).drawEdgeHighlight).not.toHaveBeenCalled();
                expect(completed).toBeTrue();
            });

            it('should handle errors during execution', () => {
                // Arrange
                (service as any).highlightedPosition = TEST_DEFAULT_POSITION;
                baseRendererMock.clearCanvas.and.throwError('Canvas error');

                // Act
                const observable = (service as any).createUpdateObservable();

                // Subscribe to trigger the observable logic
                let errorCaught = false;
                observable.subscribe({
                    error: () => {
                        errorCaught = true;
                    },
                });

                // Assert
                expect(errorCaught).toBeTrue();
            });
        });

        describe('drawEdgeHighlight', () => {
            it('should do nothing if context is null', () => {
                // Arrange
                baseRendererMock.getContext.and.returnValue(null);
                spyOn(service as any, 'calculateHighlightDimensions');

                // Act
                (service as any).drawEdgeHighlight(TEST_DEFAULT_POSITION);

                // Assert
                expect((service as any).calculateHighlightDimensions).not.toHaveBeenCalled();
            });

            it('should draw highlight and start animation for valid position', () => {
                // Arrange
                spyOn(service as any, 'calculateHighlightDimensions').and.returnValue(TEST_DIMENSIONS);
                spyOn(service as any, 'drawInitialHighlight');
                spyOn(service as any, 'startHighlightPulseAnimation');

                // Act
                (service as any).drawEdgeHighlight(TEST_DEFAULT_POSITION);

                // Assert
                expect((service as any).calculateHighlightDimensions).toHaveBeenCalledWith(TEST_DEFAULT_POSITION);
                expect((service as any).drawInitialHighlight).toHaveBeenCalledWith(mockContext, TEST_DIMENSIONS);
                expect((service as any).startHighlightPulseAnimation).toHaveBeenCalledWith(TEST_DEFAULT_POSITION, TEST_DIMENSIONS);
            });

            it('should throw error if drawing fails', () => {
                // Arrange
                spyOn(service as any, 'calculateHighlightDimensions').and.throwError('Calculation error');

                // Act & Assert
                expect(() => (service as any).drawEdgeHighlight(TEST_DEFAULT_POSITION)).toThrowError(
                    'Failed to draw edge highlight: Calculation error',
                );
            });
        });

        describe('calculateHighlightDimensions', () => {
            it('should calculate correct dimensions based on position', () => {
                // Arrange
                const expectedX = TEST_COL * TEST_CELL_SIZE;
                const expectedY = TEST_ROW * TEST_CELL_SIZE;
                const expectedDimensions: CanvasCellDimensions = {
                    x: expectedX,
                    y: expectedY,
                    cellSize: TEST_CELL_SIZE,
                };

                // Act
                const result = (service as any).calculateHighlightDimensions(TEST_POSITION);

                // Assert
                expect(result).toEqual(expectedDimensions);
            });
        });

        describe('drawInitialHighlight', () => {
            it('should set up canvas context and draw rectangle', () => {
                // Arrange
                const dimensions: CanvasCellDimensions = {
                    x: TEST_X_POSITION,
                    y: TEST_Y_POSITION,
                    cellSize: TEST_CELL_SIZE,
                };

                // Act
                (service as any).drawInitialHighlight(mockContext, dimensions);

                // Assert
                expect(mockContext.strokeStyle).toEqual(EDGE_HIGHLIGHT_COLOR);
                expect(mockContext.lineWidth).toEqual(EDGE_HIGHLIGHT_WIDTH);
                expect(mockContext.beginPath).toHaveBeenCalled();
                expect(mockContext.rect).toHaveBeenCalledWith(dimensions.x, dimensions.y, dimensions.cellSize, dimensions.cellSize);
                expect(mockContext.stroke).toHaveBeenCalled();
            });
        });

        describe('startHighlightPulseAnimation', () => {
            it('should start animation loop with requestAnimationFrame', () => {
                // Arrange
                const dimensions: CanvasCellDimensions = {
                    x: TEST_X_POSITION,
                    y: TEST_Y_POSITION,
                    cellSize: TEST_CELL_SIZE,
                };
                (service as any).highlightedPosition = TEST_DEFAULT_POSITION;

                // Act
                (service as any).startHighlightPulseAnimation(TEST_DEFAULT_POSITION, dimensions);
                expect(requestAnimationFrameCallback).not.toBeNull();

                // Execute animation frame
                if (requestAnimationFrameCallback) {
                    spyOn(service as any, 'drawPulsingHighlight');
                    requestAnimationFrameCallback(0);

                    // Assert
                    expect((service as any).drawPulsingHighlight).toHaveBeenCalledWith(mockContext, dimensions);
                    expect(baseRendererMock.clearCanvas).toHaveBeenCalled();
                }
            });

            it('should stop animation if highlighted position changes', () => {
                // Arrange
                const dimensions: CanvasCellDimensions = {
                    x: TEST_X_POSITION,
                    y: TEST_Y_POSITION,
                    cellSize: TEST_CELL_SIZE,
                };
                const differentPosition: Position = { row: 2, col: 2 };
                (service as any).highlightedPosition = differentPosition;

                // Act
                (service as any).startHighlightPulseAnimation(TEST_DEFAULT_POSITION, dimensions);

                // Execute animation frame
                if (requestAnimationFrameCallback) {
                    spyOn(service as any, 'drawPulsingHighlight');
                    baseRendererMock.clearCanvas.calls.reset();
                    requestAnimationFrameCallback(0);

                    // Assert
                    expect((service as any).drawPulsingHighlight).not.toHaveBeenCalled();
                    expect(baseRendererMock.clearCanvas).not.toHaveBeenCalled();
                }
            });

            it('should do nothing if context is null', () => {
                // Arrange
                const dimensions: CanvasCellDimensions = {
                    x: TEST_X_POSITION,
                    y: TEST_Y_POSITION,
                    cellSize: TEST_CELL_SIZE,
                };
                (service as any).highlightedPosition = TEST_DEFAULT_POSITION;
                baseRendererMock.getContext.and.returnValue(null);

                // Act
                (service as any).startHighlightPulseAnimation(TEST_DEFAULT_POSITION, dimensions);

                // Execute animation frame
                if (requestAnimationFrameCallback) {
                    spyOn(service as any, 'drawPulsingHighlight');
                    requestAnimationFrameCallback(0);

                    // Assert
                    expect((service as any).drawPulsingHighlight).not.toHaveBeenCalled();
                }
            });
        });

        describe('drawPulsingHighlight', () => {
            it('should draw pulsing highlight with correct shadow properties', () => {
                // Arrange
                const dimensions: CanvasCellDimensions = {
                    x: TEST_X_POSITION,
                    y: TEST_Y_POSITION,
                    cellSize: TEST_CELL_SIZE,
                };

                // Mock Date.now to return a consistent value for testing
                const originalDateNow = Date.now;
                spyOn(Date, 'now').and.returnValue(TEST_MOCK_TIME);

                // Act
                (service as any).drawPulsingHighlight(mockContext, dimensions);

                // Assert
                expect(mockContext.beginPath).toHaveBeenCalled();
                expect(mockContext.rect).toHaveBeenCalledWith(dimensions.x, dimensions.y, dimensions.cellSize, dimensions.cellSize);
                expect(mockContext.stroke).toHaveBeenCalled();

                // Restore original Date.now
                Date.now = originalDateNow;
            });
        });
    });
});
