/* eslint-disable max-lines */
import { provideZoneChangeDetection } from '@angular/core';
import { TestBed } from '@angular/core/testing';
import { HIDDEN_STYLE_VALUE } from '@app/constants/canvas-core.constants';
import { EDGE_HIGHLIGHT_COLOR, EDGE_HIGHLIGHT_WIDTH } from '@app/constants/canvas-renderers.constants';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { BaseRenderer } from '@app/services/base-renderer/base-renderer.service';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { Subject } from 'rxjs';
import { EdgeHighlightRendererService } from './edge-highlight-renderer.service';

// Test constants
const TEST_CELL_SIZE = 50;
const TEST_X_POSITION = 50;
const TEST_Y_POSITION = 50;
const TEST_MOCK_TIME = 1000;
const TEST_ANIMATION_TIME = 100;
const TEST_ROW = 2;
const TEST_COL = 3;

fdescribe('EdgeHighlightRendererService', () => {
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
                { provide: BaseRenderer, useValue: baseRendererMock },
                provideZoneChangeDetection({ eventCoalescing: false }),
            ],
        });

        service = TestBed.inject(EdgeHighlightRendererService);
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
            (service as any).highlightedPosition = { row: 1, col: 1 };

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
            const position: Position = { row: 1, col: 1 };

            // Act
            await service.highlightPosition(position);

            // Assert
            expect(baseRendererMock.clearCanvas).not.toHaveBeenCalled();
        });

        it('should return early if baseRenderer initialization validation fails', async () => {
            // Arrange
            baseRendererMock.validateInitialization.and.throwError('Not initialized');
            const position: Position = { row: 1, col: 1 };

            // Act
            await service.highlightPosition(position);

            // Assert
            expect(baseRendererMock.clearCanvas).not.toHaveBeenCalled();
        });

        it('should return early if position validation fails', async () => {
            // Arrange
            baseRendererMock.validatePosition.and.throwError('Invalid position');
            const position: Position = { row: 1, col: 1 };

            // Act
            await service.highlightPosition(position);

            // Assert
            expect((service as any).highlightedPosition).toBeNull();
            expect(baseRendererMock.clearCanvas).toHaveBeenCalled();
        });

        it('should set highlightedPosition and start animation for valid position', async () => {
            // Arrange
            const position: Position = { row: 1, col: 1 };
            spyOn(service as any, 'startHighlightAnimation').and.resolveTo();

            // Act
            await service.highlightPosition(position);

            // Assert
            expect((service as any).highlightedPosition).toEqual(position);
            expect((service as any).startHighlightAnimation).toHaveBeenCalled();
        });

        it('should handle errors during highlighting', async () => {
            // Arrange
            const position: Position = { row: 1, col: 1 };
            baseRendererMock.clearCanvas.and.throwError('Canvas error');

            // Act
            const result = await service.highlightPosition(position);

            // Assert
            expect(result).toBeUndefined();
        });

        it('should cancel previous operation when highlighting a new position', async () => {
            // Arrange
            const position: Position = { row: 1, col: 1 };
            spyOn((service as any).cancelOperation$, 'next');

            // Act
            await service.highlightPosition(position);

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
                const position: Position = { row: 1, col: 1 };
                baseRendererMock.validatePosition.and.throwError('Invalid position');

                // Act
                const result = (service as any).validateAndSetPosition(position);

                // Assert
                expect(result).toBeFalse();
                expect((service as any).highlightedPosition).toBeNull();
            });

            it('should set highlightedPosition and return true for valid position', () => {
                // Arrange
                const position: Position = { row: 1, col: 1 };

                // Act
                const result = (service as any).validateAndSetPosition(position);

                // Assert
                expect(result).toBeTrue();
                expect((service as any).highlightedPosition).toEqual(position);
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
                (service as any).highlightedPosition = { row: 1, col: 1 };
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
                expect((service as any).drawEdgeHighlight).toHaveBeenCalledWith({ row: 1, col: 1 });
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
                (service as any).highlightedPosition = { row: 1, col: 1 };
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
                (service as any).drawEdgeHighlight({ row: 1, col: 1 });

                // Assert
                expect((service as any).calculateHighlightDimensions).not.toHaveBeenCalled();
            });

            it('should draw highlight and start animation for valid position', () => {
                // Arrange
                const position: Position = { row: 1, col: 1 };
                const dimensions = { x: TEST_X_POSITION, y: TEST_Y_POSITION, cellSize: TEST_CELL_SIZE };
                spyOn(service as any, 'calculateHighlightDimensions').and.returnValue(dimensions);
                spyOn(service as any, 'drawInitialHighlight');
                spyOn(service as any, 'startHighlightPulseAnimation');

                // Act
                (service as any).drawEdgeHighlight(position);

                // Assert
                expect((service as any).calculateHighlightDimensions).toHaveBeenCalledWith(position);
                expect((service as any).drawInitialHighlight).toHaveBeenCalledWith(mockContext, TEST_X_POSITION, TEST_Y_POSITION, TEST_CELL_SIZE);
                expect((service as any).startHighlightPulseAnimation).toHaveBeenCalledWith(
                    position,
                    TEST_X_POSITION,
                    TEST_Y_POSITION,
                    TEST_CELL_SIZE,
                );
            });

            it('should throw error if drawing fails', () => {
                // Arrange
                const position: Position = { row: 1, col: 1 };
                spyOn(service as any, 'calculateHighlightDimensions').and.throwError('Calculation error');

                // Act & Assert
                expect(() => (service as any).drawEdgeHighlight(position)).toThrowError('Failed to draw edge highlight: Calculation error');
            });
        });

        describe('calculateHighlightDimensions', () => {
            it('should calculate correct dimensions based on position', () => {
                // Arrange
                const position: Position = { row: TEST_ROW, col: TEST_COL };
                const expectedX = TEST_COL * TEST_CELL_SIZE;
                const expectedY = TEST_ROW * TEST_CELL_SIZE;

                // Act
                const result = (service as any).calculateHighlightDimensions(position);

                // Assert
                expect(result).toEqual({ x: expectedX, y: expectedY, cellSize: TEST_CELL_SIZE });
            });
        });

        describe('getValidContext', () => {
            it('should return context from baseRenderer', () => {
                // Arrange
                const expectedContext = mockContext;

                // Act
                const result = (service as any).getValidContext();

                // Assert
                expect(baseRendererMock.getContext).toHaveBeenCalled();
                expect(result).toBe(expectedContext);
            });

            it('should return null when baseRenderer returns null', () => {
                // Arrange
                baseRendererMock.getContext.and.returnValue(null);

                // Act
                const result = (service as any).getValidContext();

                // Assert
                expect(result).toBeNull();
            });
        });

        describe('drawInitialHighlight', () => {
            it('should set up canvas context and draw rectangle', () => {
                // Arrange
                const x = TEST_X_POSITION;
                const y = TEST_Y_POSITION;
                const cellSize = TEST_CELL_SIZE;

                // Act
                (service as any).drawInitialHighlight(mockContext, x, y, cellSize);

                // Assert
                expect(mockContext.strokeStyle).toEqual(EDGE_HIGHLIGHT_COLOR);
                expect(mockContext.lineWidth).toEqual(EDGE_HIGHLIGHT_WIDTH);
                expect(mockContext.beginPath).toHaveBeenCalled();
                expect(mockContext.rect).toHaveBeenCalledWith(x, y, cellSize, cellSize);
                expect(mockContext.stroke).toHaveBeenCalled();
            });
        });

        describe('startHighlightPulseAnimation', () => {
            it('should start animation loop with requestAnimationFrame', () => {
                // Arrange
                const position: Position = { row: 1, col: 1 };
                const x = TEST_X_POSITION;
                const y = TEST_Y_POSITION;
                const cellSize = TEST_CELL_SIZE;
                (service as any).highlightedPosition = position;

                // Act
                (service as any).startHighlightPulseAnimation(position, x, y, cellSize);
                expect(requestAnimationFrameCallback).not.toBeNull();

                // Execute animation frame
                if (requestAnimationFrameCallback) {
                    spyOn(service as any, 'drawPulsingHighlight');
                    requestAnimationFrameCallback(0);

                    // Assert
                    expect((service as any).drawPulsingHighlight).toHaveBeenCalledWith(mockContext, x, y, cellSize);
                    expect(baseRendererMock.clearCanvas).toHaveBeenCalled();
                }
            });

            it('should continue animation for multiple frames when position remains the same', () => {
                // Arrange
                const position: Position = { row: 1, col: 1 };
                const x = TEST_X_POSITION;
                const y = TEST_Y_POSITION;
                const cellSize = TEST_CELL_SIZE;
                (service as any).highlightedPosition = position;

                // Create local spies for testing multiple animation frames
                let drawPulsingHighlightSpy: jasmine.Spy;
                let clearCanvasSpy: jasmine.Spy;

                // Set up the animation
                (service as any).startHighlightPulseAnimation(position, x, y, cellSize);
                expect(requestAnimationFrameCallback).not.toBeNull();

                // First animation frame
                if (requestAnimationFrameCallback) {
                    drawPulsingHighlightSpy = spyOn(service as any, 'drawPulsingHighlight').and.callThrough();
                    clearCanvasSpy = baseRendererMock.clearCanvas;

                    // Execute first frame
                    requestAnimationFrameCallback(0);
                    expect(drawPulsingHighlightSpy).toHaveBeenCalledTimes(1);
                    expect(clearCanvasSpy).toHaveBeenCalledTimes(1);

                    // Reset counts for next test
                    drawPulsingHighlightSpy.calls.reset();
                    clearCanvasSpy.calls.reset();

                    // Execute second frame - this should request another frame
                    requestAnimationFrameCallback(TEST_ANIMATION_TIME); // Simulate time passed
                    expect(drawPulsingHighlightSpy).toHaveBeenCalledTimes(1);
                    expect(clearCanvasSpy).toHaveBeenCalledTimes(1);
                    expect(requestAnimationFrameCallback).not.toBeNull(); // Verify next frame is scheduled
                }
            });

            it('should stop animation if highlighted position changes', () => {
                // Arrange
                const position: Position = { row: 1, col: 1 };
                const x = TEST_X_POSITION;
                const y = TEST_Y_POSITION;
                const cellSize = TEST_CELL_SIZE;
                (service as any).highlightedPosition = { row: 2, col: 2 }; // Different position

                // Act
                (service as any).startHighlightPulseAnimation(position, x, y, cellSize);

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
                const position: Position = { row: 1, col: 1 };
                const x = TEST_X_POSITION;
                const y = TEST_Y_POSITION;
                const cellSize = TEST_CELL_SIZE;
                (service as any).highlightedPosition = position;
                baseRendererMock.getContext.and.returnValue(null);

                // Act
                (service as any).startHighlightPulseAnimation(position, x, y, cellSize);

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
                const x = TEST_X_POSITION;
                const y = TEST_Y_POSITION;
                const cellSize = TEST_CELL_SIZE;

                // Track blur values during execution
                let capturedBlurValue = 0;
                const originalShadowBlurSetter = Object.getOwnPropertyDescriptor(mockContext, 'shadowBlur')?.set;

                // Override the shadow blur setter to capture intermediate values
                Object.defineProperty(mockContext, 'shadowBlur', {
                    get() {
                        return contextProperties.shadowBlur;
                    },
                    set(value) {
                        // Capture non-zero values to verify blur was set before reset
                        if (value > 0) {
                            capturedBlurValue = value;
                        }
                        contextProperties.shadowBlur = value;
                    },
                    configurable: true,
                });

                // Mock Date.now to return a consistent value for testing
                const originalDateNow = Date.now;
                spyOn(Date, 'now').and.returnValue(TEST_MOCK_TIME);

                // Act
                (service as any).drawPulsingHighlight(mockContext, x, y, cellSize);

                // Assert
                expect(mockContext.shadowColor).toEqual(EDGE_HIGHLIGHT_COLOR);
                expect(mockContext.shadowBlur).toEqual(0); // Final value should be 0
                expect(mockContext.strokeStyle).toEqual(EDGE_HIGHLIGHT_COLOR);
                expect(mockContext.lineWidth).toEqual(EDGE_HIGHLIGHT_WIDTH);
                expect(mockContext.beginPath).toHaveBeenCalled();
                expect(mockContext.rect).toHaveBeenCalledWith(x, y, cellSize, cellSize);
                expect(mockContext.stroke).toHaveBeenCalled();

                // Verify a non-zero blur value was set during execution
                expect(capturedBlurValue).toBeGreaterThan(0);

                // Restore original setter and Date.now
                if (originalShadowBlurSetter) {
                    Object.defineProperty(mockContext, 'shadowBlur', {
                        set: originalShadowBlurSetter,
                        get() {
                            return contextProperties.shadowBlur;
                        },
                        configurable: true,
                    });
                }
                Date.now = originalDateNow;
            });
        });
    });
});
