/* eslint-disable max-lines */
import { computed, DestroyRef, ElementRef, provideZoneChangeDetection, signal } from '@angular/core';
import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { KeyboardKey, PlayerMovementState } from '@app/enums/gameplay.enum';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { DebugModeStateService } from '@app/services/debug-mode-state/debug-mode-state.service';
import { GameCanvasControllerService } from '@app/services/game-canvas-controller/game-canvas-controller.service';
import { GameCanvasRendererService } from '@app/services/game-canvas-renderer/game-canvas-renderer.service';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { HoverPathService } from '@app/services/hover-path/hover-path.service';
import { PossibleMovesHighlightService } from '@app/services/possible-moves-highlight/possible-moves-highlight.service';
import { GameCanvasComponent } from './game-canvas.component';

// Test constants
const TEST_VALUES = {
    canvasBounds: {
        left: 10,
        right: 110,
        top: 20,
        bottom: 120,
    },
    mousePosition: {
        inside: { x: 50, y: 60 },
        outside: { x: 5, y: 60 },
    },
    position: { row: 1, col: 1 },
    canvasCount: 8, // Number of canvas references in the component
} as const;

// Timer constants
const DEFAULT_TIMER_VALUE = 10;
const TRANSITION_THRESHOLD = 2;
const NON_TRANSITION_TIMER_VALUE = 3;

fdescribe('GameCanvasComponent', () => {
    let component: GameCanvasComponent;
    let fixture: ComponentFixture<GameCanvasComponent>;
    let gameRendererSpy: jasmine.SpyObj<GameCanvasRendererService>;
    let gameControllerSpy: jasmine.SpyObj<GameCanvasControllerService>;
    let gameStateSpy: jasmine.SpyObj<GameStateService>;
    let highlightMediatorSpy: jasmine.SpyObj<PossibleMovesHighlightService>;
    let debugModeServiceSpy: jasmine.SpyObj<DebugModeStateService>;
    let hoverPathServiceSpy: jasmine.SpyObj<HoverPathService>;
    let destroyRefSpy: jasmine.SpyObj<DestroyRef>;

    // Variables to control the state
    let playerMovementState = PlayerMovementState.Idle;

    // Create signals
    const rendererReadySignal = signal(false);
    const playerTurnSignal = signal(false);
    const timerSignal = signal(DEFAULT_TIMER_VALUE); // Default timer value, not in transition state

    beforeEach(async () => {
        destroyRefSpy = jasmine.createSpyObj('DestroyRef', ['onDestroy']);

        // Create base spies
        gameRendererSpy = jasmine.createSpyObj('GameCanvasRendererService', ['initializeCanvasLayers', 'getGridIndex']);

        gameControllerSpy = jasmine.createSpyObj('GameCanvasControllerService', ['onMouseDown']);
        gameStateSpy = jasmine.createSpyObj('GameStateService', ['myPlayerId']);
        highlightMediatorSpy = jasmine.createSpyObj('PossibleMovesHighlightService', ['initialize']);
        debugModeServiceSpy = jasmine.createSpyObj('DebugModeStateService', ['toggleDebugMode', 'isDebugModeEnabled']);
        hoverPathServiceSpy = jasmine.createSpyObj('HoverPathService', ['onHover', 'onHoverEnd', 'clearAllPaths']);

        // Configure return values
        gameRendererSpy.initializeCanvasLayers.and.returnValue(Promise.resolve());
        gameRendererSpy.getGridIndex.and.returnValue(TEST_VALUES.position);
        gameStateSpy.myPlayerId.and.returnValue('player1');
        debugModeServiceSpy.isDebugModeEnabled.and.returnValue(false);

        // Define the isReady signal getter
        Object.defineProperty(gameRendererSpy, 'isReady', {
            get: () => computed(() => rendererReadySignal()),
        });

        // Define the isMyTurn signal getter
        Object.defineProperty(gameStateSpy, 'isMyTurn', {
            get: () => computed(() => playerTurnSignal()),
        });

        // Define the timer signal getter
        Object.defineProperty(gameStateSpy, 'timer', {
            get: () => computed(() => timerSignal()),
        });

        // Mock the movement state to return a function that gives the current state
        Object.defineProperty(gameControllerSpy, 'movementState', {
            get() {
                return function () {
                    return playerMovementState;
                };
            },
        });

        await TestBed.configureTestingModule({
            imports: [GameCanvasComponent],
            providers: [
                provideZoneChangeDetection({ eventCoalescing: false }),
                { provide: GameCanvasRendererService, useValue: gameRendererSpy },
                { provide: GameCanvasControllerService, useValue: gameControllerSpy },
                { provide: GameStateService, useValue: gameStateSpy },
                { provide: PossibleMovesHighlightService, useValue: highlightMediatorSpy },
                { provide: DebugModeStateService, useValue: debugModeServiceSpy },
                { provide: HoverPathService, useValue: hoverPathServiceSpy },
                { provide: DestroyRef, useValue: destroyRefSpy },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(GameCanvasComponent);
        component = fixture.componentInstance;
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    describe('isLoading computed property', () => {
        it('should return true when renderer is not ready', () => {
            // Arrange
            rendererReadySignal.set(false);
            fixture.detectChanges();

            // Act
            const result = component.isLoading();

            // Assert
            expect(result).toBeTrue();
        });

        it('should return false when renderer is ready', () => {
            // Arrange
            rendererReadySignal.set(true);
            fixture.detectChanges();

            // Act
            const result = component.isLoading();

            // Assert
            expect(result).toBeFalse();
        });
    });

    describe('ngAfterViewInit', () => {
        it('should initialize canvas layers when canvas references exist', fakeAsync(() => {
            // Arrange
            const mockCanvas = document.createElement('canvas');
            const mockElementRef = new ElementRef(mockCanvas);

            // Set all canvas references
            Object.defineProperties(component, {
                tilesCanvasRef: { value: mockElementRef },
                itemsCanvasRef: { value: mockElementRef },
                highlightCanvasRef: { value: mockElementRef },
                edgeHighlightCanvasRef: { value: mockElementRef },
                infoCanvasRef: { value: mockElementRef },
                pathCanvasRef: { value: mockElementRef },
                avatarCanvasRef: { value: mockElementRef },
                interactionCanvasRef: { value: mockElementRef },
            });

            // Spy on hasCanvasReferences
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(component, 'hasCanvasReferences').and.returnValue(true);

            // Act
            component.ngAfterViewInit();
            tick();

            // Assert
            expect(gameRendererSpy.initializeCanvasLayers).toHaveBeenCalled();

            // Check that the signal was set (requires accessing private member, use any)
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            expect((component as any).isInitializedSignal()).toBeTrue();
            expect(highlightMediatorSpy.initialize).toHaveBeenCalled();
        }));

        it('should not initialize canvas layers when canvas references do not exist', () => {
            // Arrange
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(component, 'hasCanvasReferences').and.returnValue(false);

            // Act
            component.ngAfterViewInit();

            // Assert
            expect(gameRendererSpy.initializeCanvasLayers).not.toHaveBeenCalled();
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            expect((component as any).isInitializedSignal()).toBeFalse();
        });
    });

    describe('onMouseDown', () => {
        it('should call gameCanvasController.onMouseDown when initialized and mouse is over canvas', fakeAsync(() => {
            // Arrange
            const mockEvent = new MouseEvent('mousedown');
            spyOn(mockEvent, 'preventDefault');

            // Setup private isInitializedSignal
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            (component as any).isInitializedSignal.set(true);

            // Set timer to a value > 2 to avoid the timer check
            timerSignal.set(DEFAULT_TIMER_VALUE);
            // Set player turn to true
            playerTurnSignal.set(true);

            // Instead of modifying read-only properties, just spy on the methods
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(component, 'canHandleEvent').and.returnValue(true);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(component, 'getGridPosition').and.returnValue(TEST_VALUES.position);

            // Act
            component.onMouseDown(mockEvent);
            tick();

            // Assert
            expect(gameControllerSpy.onMouseDown).toHaveBeenCalledWith(mockEvent, TEST_VALUES.position);
            expect(mockEvent.preventDefault).toHaveBeenCalled();
        }));

        it('should not call gameCanvasController.onMouseDown when not initialized', async () => {
            // Arrange
            const mockEvent = new MouseEvent('mousedown');

            // Spy on canHandleEvent
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(component, 'canHandleEvent').and.returnValue(false);

            // Act
            await component.onMouseDown(mockEvent);

            // Assert
            expect(gameControllerSpy.onMouseDown).not.toHaveBeenCalled();
        });
    });

    describe('onMouseMove', () => {
        it('should update hover state when position has changed and can handle hover', () => {
            // Arrange
            const mockEvent = new MouseEvent('mousemove');

            // Setup expected state
            playerTurnSignal.set(true);
            playerMovementState = PlayerMovementState.Idle;

            // Spy on private methods
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(component, 'shouldProcessHover').and.returnValue(true);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(component, 'getGridPosition').and.returnValue(TEST_VALUES.position);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(component, 'hasPositionChanged').and.returnValue(true);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(component, 'updateHoverState');

            // Act
            component.onMouseMove(mockEvent);
            fixture.detectChanges();

            // Assert
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            expect((component as any).updateHoverState).toHaveBeenCalledWith(TEST_VALUES.position);
        });

        it('should not update hover state when position has not changed', () => {
            // Arrange
            const mockEvent = new MouseEvent('mousemove');

            // Spy on private methods
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(component, 'shouldProcessHover').and.returnValue(true);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(component, 'getGridPosition').and.returnValue(TEST_VALUES.position);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(component, 'hasPositionChanged').and.returnValue(false);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(component, 'updateHoverState');

            // Act
            component.onMouseMove(mockEvent);
            fixture.detectChanges();

            // Assert
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            expect((component as any).updateHoverState).not.toHaveBeenCalled();
        });

        it('should not process hover when shouldProcessHover returns false', () => {
            // Arrange
            const mockEvent = new MouseEvent('mousemove');

            // Spy on private methods
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(component, 'shouldProcessHover').and.returnValue(false);
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(component, 'getGridPosition');
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(component, 'hasPositionChanged');
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(component, 'updateHoverState');

            // Act
            component.onMouseMove(mockEvent);
            fixture.detectChanges();

            // Assert
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            expect((component as any).getGridPosition).not.toHaveBeenCalled();
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            expect((component as any).hasPositionChanged).not.toHaveBeenCalled();
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            expect((component as any).updateHoverState).not.toHaveBeenCalled();
        });
    });

    describe('onMouseLeave', () => {
        it('should call handleHoverEnd when mouse leaves', () => {
            // Arrange
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(component, 'handleHoverEnd');

            // Act
            component.onMouseLeave();
            fixture.detectChanges();

            // Assert
            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            expect((component as any).handleHoverEnd).toHaveBeenCalled();
        });
    });

    describe('onKeyDown', () => {
        it('should toggle debug mode when "d" key is pressed and component is initialized', () => {
            // Arrange
            const event = new KeyboardEvent('keydown', { key: KeyboardKey.D });
            spyOn(event, 'preventDefault');

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(component, 'isInitialized').and.returnValue(true);

            // Act
            component.onKeyDown(event);
            fixture.detectChanges();

            // Assert
            expect(debugModeServiceSpy.toggleDebugMode).toHaveBeenCalled();
            expect(event.preventDefault).toHaveBeenCalled();
        });

        it('should handle "D" key (uppercase) the same as "d"', () => {
            // Arrange
            const event = new KeyboardEvent('keydown', { key: 'D' });
            spyOn(event, 'preventDefault');

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(component, 'isInitialized').and.returnValue(true);

            // Act
            component.onKeyDown(event);
            fixture.detectChanges();

            // Assert
            expect(debugModeServiceSpy.toggleDebugMode).toHaveBeenCalled();
            expect(event.preventDefault).toHaveBeenCalled();
        });

        it('should not toggle debug mode when other key is pressed', () => {
            // Arrange
            const event = new KeyboardEvent('keydown', { key: 'a' });
            spyOn(event, 'preventDefault');

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(component, 'isInitialized').and.returnValue(true);

            // Act
            component.onKeyDown(event);
            fixture.detectChanges();

            // Assert
            expect(debugModeServiceSpy.toggleDebugMode).not.toHaveBeenCalled();
            expect(event.preventDefault).not.toHaveBeenCalled();
        });

        it('should not toggle debug mode when component is not initialized', () => {
            // Arrange
            const event = new KeyboardEvent('keydown', { key: KeyboardKey.D });
            spyOn(event, 'preventDefault');

            // eslint-disable-next-line @typescript-eslint/no-explicit-any
            spyOn<any>(component, 'isInitialized').and.returnValue(false);

            // Act
            component.onKeyDown(event);
            fixture.detectChanges();

            // Assert
            expect(debugModeServiceSpy.toggleDebugMode).not.toHaveBeenCalled();
            expect(event.preventDefault).not.toHaveBeenCalled();
        });
    });

    describe('onContextMenu', () => {
        it('should prevent default context menu and return false', () => {
            // Arrange
            const mockEvent = new MouseEvent('contextmenu');
            spyOn(mockEvent, 'preventDefault');

            // Act
            const result = component.onContextMenu(mockEvent);
            fixture.detectChanges();

            // Assert
            expect(mockEvent.preventDefault).toHaveBeenCalled();
            expect(result).toBeFalse();
        });
    });

    describe('private methods', () => {
        describe('hasCanvasReferences', () => {
            it('should return true when all canvas references exist', () => {
                // Arrange
                setupCanvasReferences(component);

                // Act
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const result = (component as any).hasCanvasReferences();

                // Assert
                expect(result).toBeTrue();
            });

            it('should return false when any canvas reference is missing', () => {
                // Arrange
                const mockCanvas = document.createElement('canvas');
                const mockElementRef = new ElementRef(mockCanvas);

                // Set only some canvas references
                Object.defineProperties(component, {
                    tilesCanvasRef: { value: mockElementRef },
                    itemsCanvasRef: { value: mockElementRef },
                    // Missing highlightCanvasRef
                });

                // Act
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const result = (component as any).hasCanvasReferences();

                // Assert
                expect(result).toBeFalse();
            });
        });

        describe('canHandleEvent', () => {
            it('should return true when initialized and mouse is over canvas', () => {
                // Arrange
                const mockEvent = new MouseEvent('mousedown');

                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                spyOn<any>(component, 'isInitialized').and.returnValue(true);
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                spyOn<any>(component, 'isMouseOverCanvas').and.returnValue(true);

                // Act
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const result = (component as any).canHandleEvent(mockEvent);

                // Assert
                expect(result).toBeTrue();
            });

            it('should return false when not initialized', () => {
                // Arrange
                const mockEvent = new MouseEvent('mousedown');

                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                spyOn<any>(component, 'isInitialized').and.returnValue(false);
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                spyOn<any>(component, 'isMouseOverCanvas');

                // Act
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const result = (component as any).canHandleEvent(mockEvent);

                // Assert
                expect(result).toBeFalse();
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                expect((component as any).isMouseOverCanvas).not.toHaveBeenCalled();
            });
        });

        describe('getGridPosition', () => {
            it('should call gameRenderer.getGridIndex with correct coordinates', () => {
                // Arrange
                const clientX = 100;
                const clientY = 200;
                const mockEvent = new MouseEvent('mousedown', { clientX, clientY });

                // Act
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const result = (component as any).getGridPosition(mockEvent);

                // Assert
                expect(gameRendererSpy.getGridIndex).toHaveBeenCalledWith(clientX, clientY);
                expect(result).toEqual(TEST_VALUES.position);
            });
        });

        describe('handleHoverEnd', () => {
            it('should call onHoverEnd and clear lastHoverPosition if it exists', () => {
                // Arrange
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                (component as any).lastHoverPosition = TEST_VALUES.position;

                // Act
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                (component as any).handleHoverEnd();

                // Assert
                expect(hoverPathServiceSpy.onHoverEnd).toHaveBeenCalled();
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                expect((component as any).lastHoverPosition).toBeNull();
            });

            it('should not call onHoverEnd if lastHoverPosition is null', () => {
                // Arrange
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                (component as any).lastHoverPosition = null;

                // Act
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                (component as any).handleHoverEnd();

                // Assert
                expect(hoverPathServiceSpy.onHoverEnd).not.toHaveBeenCalled();
            });
        });

        describe('shouldProcessHover', () => {
            it('should return true when player can interact and event can be handled', () => {
                // Arrange
                const mockEvent = new MouseEvent('mousemove');
                playerTurnSignal.set(true);
                playerMovementState = PlayerMovementState.Idle;
                // Explicitly set timer to a value above transition threshold
                timerSignal.set(DEFAULT_TIMER_VALUE);
                fixture.detectChanges();

                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                spyOn<any>(component, 'canHandleEvent').and.returnValue(true);
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                spyOn<any>(component, 'handleHoverEnd');

                // Act
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const result = (component as any).shouldProcessHover(mockEvent);

                // Assert
                expect(result).toBeTrue();
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                expect((component as any).handleHoverEnd).not.toHaveBeenCalled();
            });

            it('should return false when not player turn', () => {
                // Arrange
                const mockEvent = new MouseEvent('mousemove');
                playerTurnSignal.set(false);
                playerMovementState = PlayerMovementState.Idle;

                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                spyOn<any>(component, 'handleHoverEnd');

                // Act
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const result = (component as any).shouldProcessHover(mockEvent);

                // Assert
                expect(result).toBeFalse();
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                expect((component as any).handleHoverEnd).toHaveBeenCalled();
            });

            it('should return false when player is not idle', () => {
                // Arrange
                const mockEvent = new MouseEvent('mousemove');
                playerTurnSignal.set(true);
                playerMovementState = PlayerMovementState.Moving;

                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                spyOn<any>(component, 'handleHoverEnd');

                // Act
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const result = (component as any).shouldProcessHover(mockEvent);

                // Assert
                expect(result).toBeFalse();
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                expect((component as any).handleHoverEnd).toHaveBeenCalled();
            });

            it('should return false when event cannot be handled', () => {
                // Arrange
                const mockEvent = new MouseEvent('mousemove');
                playerTurnSignal.set(true);
                playerMovementState = PlayerMovementState.Idle;

                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                spyOn<any>(component, 'canHandleEvent').and.returnValue(false);
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                spyOn<any>(component, 'handleHoverEnd');

                // Act
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const result = (component as any).shouldProcessHover(mockEvent);

                // Assert
                expect(result).toBeFalse();
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                expect((component as any).handleHoverEnd).toHaveBeenCalled();
            });
        });

        describe('hasPositionChanged', () => {
            it('should return true when lastHoverPosition is null', () => {
                // Arrange
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                (component as any).lastHoverPosition = null;
                const newPosition = { row: 2, col: 2 };

                // Act
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const result = (component as any).hasPositionChanged(newPosition);

                // Assert
                expect(result).toBeTrue();
            });

            it('should return true when row has changed', () => {
                // Arrange
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                (component as any).lastHoverPosition = { row: 1, col: 1 };
                const newPosition = { row: 2, col: 1 };

                // Act
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const result = (component as any).hasPositionChanged(newPosition);

                // Assert
                expect(result).toBeTrue();
            });

            it('should return true when column has changed', () => {
                // Arrange
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                (component as any).lastHoverPosition = { row: 1, col: 1 };
                const newPosition = { row: 1, col: 2 };

                // Act
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const result = (component as any).hasPositionChanged(newPosition);

                // Assert
                expect(result).toBeTrue();
            });

            it('should return false when position has not changed', () => {
                // Arrange
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                (component as any).lastHoverPosition = { row: 1, col: 1 };
                const newPosition = { row: 1, col: 1 };

                // Act
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const result = (component as any).hasPositionChanged(newPosition);

                // Assert
                expect(result).toBeFalse();
            });
        });

        describe('updateHoverState', () => {
            it('should update lastHoverPosition and call hoverPathService.onHover', () => {
                // Arrange
                const newPosition: Position = { row: 2, col: 2 };

                // Act
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                (component as any).updateHoverState(newPosition);

                // Assert
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                expect((component as any).lastHoverPosition).toEqual(newPosition);
                expect(hoverPathServiceSpy.onHover).toHaveBeenCalledWith(newPosition);
            });
        });

        describe('setupTurnChangeEffect', () => {
            it('should clear hover state when turn changes to not my turn', fakeAsync(() => {
                // Arrange
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                (component as any).lastHoverPosition = TEST_VALUES.position;
                hoverPathServiceSpy.onHoverEnd.calls.reset();

                // Call the method to set up the subscription
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                (component as any).setupTurnChangeEffect();

                // Act - Simulate turn change to not my turn
                playerTurnSignal.set(false);
                fixture.detectChanges(); // Explicitly run change detection
                tick(); // Process microtasks/timers

                // Assert - The hover state should be cleared
                expect(hoverPathServiceSpy.onHoverEnd).toHaveBeenCalled();
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                expect((component as any).lastHoverPosition).toBeNull();
            }));

            it('should not clear hover state when turn changes to my turn', fakeAsync(() => {
                // Arrange
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                (component as any).lastHoverPosition = TEST_VALUES.position;
                hoverPathServiceSpy.onHoverEnd.calls.reset();

                // Call the method to set up the subscription
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                (component as any).setupTurnChangeEffect();

                // Act - Simulate turn change to my turn
                playerTurnSignal.set(true);
                fixture.detectChanges(); // Explicitly run change detection
                tick(); // Process microtasks/timers

                // Assert - The hover state should not be cleared
                expect(hoverPathServiceSpy.onHoverEnd).not.toHaveBeenCalled();
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                expect((component as any).lastHoverPosition).toEqual(TEST_VALUES.position);
            }));
        });

        describe('configurePixelatedRendering', () => {
            it('should configure canvas contexts with pixelated rendering', () => {
                // Arrange
                const mockCanvas = document.createElement('canvas');
                const contextMock = mockCanvas.getContext('2d');
                const canvasLayers = {
                    tilesCanvas: mockCanvas,
                    itemsCanvas: mockCanvas,
                    highlightCanvas: mockCanvas,
                    edgeHighlightCanvas: mockCanvas,
                    pathCanvas: mockCanvas,
                    avatarCanvas: mockCanvas,
                    interactionCanvas: mockCanvas,
                };

                // Create spy on getContext to return the mock context
                spyOn(mockCanvas, 'getContext').and.returnValue(contextMock);

                // Act
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                (component as any).configurePixelatedRendering(canvasLayers);

                // Assert
                expect(mockCanvas.getContext).toHaveBeenCalledWith('2d');
                // eslint-disable-next-line @typescript-eslint/no-non-null-assertion
                if (contextMock) {
                    expect(contextMock.imageSmoothingEnabled).toBeFalse();
                }
            });

            it('should set vendor-specific properties when available', () => {
                // Arrange
                const mockCanvas = document.createElement('canvas');
                const contextMock = mockCanvas.getContext('2d') as CanvasRenderingContext2D & {
                    mozImageSmoothingEnabled: boolean;
                    webkitImageSmoothingEnabled: boolean;
                    msImageSmoothingEnabled: boolean;
                };

                if (contextMock) {
                    // Add vendor properties
                    contextMock.mozImageSmoothingEnabled = true;
                    contextMock.webkitImageSmoothingEnabled = true;
                    contextMock.msImageSmoothingEnabled = true;
                }

                const canvasLayers = {
                    tilesCanvas: mockCanvas,
                    itemsCanvas: mockCanvas,
                    highlightCanvas: mockCanvas,
                    edgeHighlightCanvas: mockCanvas,
                    pathCanvas: mockCanvas,
                    avatarCanvas: mockCanvas,
                    interactionCanvas: mockCanvas,
                };

                // Create spy on getContext to return the mock context
                spyOn(mockCanvas, 'getContext').and.returnValue(contextMock);

                // Act
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                (component as any).configurePixelatedRendering(canvasLayers);

                // Assert
                expect(mockCanvas.getContext).toHaveBeenCalledWith('2d');

                if (contextMock) {
                    expect(contextMock.imageSmoothingEnabled).toBeFalse();

                    // Test vendor-specific properties if they exist
                    if ('mozImageSmoothingEnabled' in contextMock) {
                        expect(contextMock.mozImageSmoothingEnabled).toBeFalse();
                    }
                    if ('webkitImageSmoothingEnabled' in contextMock) {
                        expect(contextMock.webkitImageSmoothingEnabled).toBeFalse();
                    }
                    if ('msImageSmoothingEnabled' in contextMock) {
                        expect(contextMock.msImageSmoothingEnabled).toBeFalse();
                    }
                }
            });
        });

        describe('isEventTargetOnCanvas', () => {
            let mockEvent: MouseEvent;
            let mockCanvas: HTMLCanvasElement;
            let mockCanvasRef: ElementRef<HTMLCanvasElement>;

            beforeEach(() => {
                mockCanvas = document.createElement('canvas');
                mockCanvasRef = new ElementRef(mockCanvas);

                // Create a mock event with specific coordinates
                mockEvent = new MouseEvent('mousemove', {
                    clientX: 100,
                    clientY: 100,
                    bubbles: true,
                });

                // Mock getBoundingClientRect to return consistent values
                spyOn(mockCanvas, 'getBoundingClientRect').and.returnValue({
                    left: 50,
                    top: 50,
                    right: 150,
                    bottom: 150,
                    width: 100,
                    height: 100,
                    x: 50,
                    y: 50,
                    toJSON: () => ({}),
                });
            });

            it('should return true when the event coordinates are within canvas bounds', () => {
                // Act
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const result = (component as any).isEventTargetOnCanvas(mockEvent, mockCanvasRef);

                // Assert
                expect(result).toBeTrue();
            });

            it('should return false when the event coordinates are outside canvas bounds', () => {
                // Arrange - create event with coordinates outside the canvas bounds
                const outsideEvent = new MouseEvent('mousemove', {
                    clientX: 200,
                    clientY: 200,
                });

                // Act
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const result = (component as any).isEventTargetOnCanvas(outsideEvent, mockCanvasRef);

                // Assert
                expect(result).toBeFalse();
            });

            it('should return false when the canvas reference is null', () => {
                // Act
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const result = (component as any).isEventTargetOnCanvas(mockEvent, null);

                // Assert
                expect(result).toBeFalse();
            });

            it('should return false when the canvas element is undefined', () => {
                // Arrange
                const nullElementRef = { nativeElement: undefined } as unknown as ElementRef<HTMLCanvasElement>;

                // Act
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const result = (component as any).isEventTargetOnCanvas(mockEvent, nullElementRef);

                // Assert
                expect(result).toBeFalse();
            });
        });

        describe('isMouseOverCanvas', () => {
            let mockEvent: MouseEvent;
            const CANVAS_COUNT = 8; // Number of canvas references to check

            beforeEach(() => {
                mockEvent = new MouseEvent('mousedown', {
                    clientX: 100,
                    clientY: 100,
                });

                // Setup canvas references without creating spies
                setupCanvasReferences(component, false);

                // Add spy just for isEventTargetOnCanvas
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                spyOn<any>(component, 'isEventTargetOnCanvas');
            });

            it('should return true if mouse is over any canvas', () => {
                // Arrange
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                (component as any).isEventTargetOnCanvas.and.returnValue(true);

                // Act
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const result = (component as any).isMouseOverCanvas(mockEvent);

                // Assert
                expect(result).toBeTrue();
                // Should stop checking after finding the first canvas
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                expect((component as any).isEventTargetOnCanvas).toHaveBeenCalledTimes(1);
            });

            it('should return false if mouse is not over any canvas', () => {
                // Arrange
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                (component as any).isEventTargetOnCanvas.and.returnValue(false);

                // Act
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const result = (component as any).isMouseOverCanvas(mockEvent);

                // Assert
                expect(result).toBeFalse();
                // Should check all canvases
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                expect((component as any).isEventTargetOnCanvas).toHaveBeenCalledTimes(CANVAS_COUNT);
            });

            it('should check canvases in the correct order', () => {
                // Arrange
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                (component as any).isEventTargetOnCanvas.and.returnValue(false);

                // Act
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                (component as any).isMouseOverCanvas(mockEvent);

                // Assert
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const calls = (component as any).isEventTargetOnCanvas.calls.all();

                // First call should be with interactionCanvasRef
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                expect(calls[0].args[1]).toBe((component as any).interactionCanvasRef);
                // Second call should be with tilesCanvasRef
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                expect(calls[1].args[1]).toBe((component as any).tilesCanvasRef);
                // Verify other canvases are checked in the expected order
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                expect(calls[2].args[1]).toBe((component as any).itemsCanvasRef);
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                expect(calls[3].args[1]).toBe((component as any).highlightCanvasRef);
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                expect(calls[4].args[1]).toBe((component as any).edgeHighlightCanvasRef);
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                expect(calls[5].args[1]).toBe((component as any).infoCanvasRef);
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                expect(calls[6].args[1]).toBe((component as any).pathCanvasRef);
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                expect(calls[7].args[1]).toBe((component as any).avatarCanvasRef);
            });
        });

        describe('isInTransitionState computed property', () => {
            it('should return true when timer is 2 seconds and it is my turn', () => {
                // Arrange
                timerSignal.set(TRANSITION_THRESHOLD);
                playerTurnSignal.set(true);
                fixture.detectChanges();

                // Act
                const result = component.isInTransitionState();

                // Assert
                expect(result).toBeTrue();
            });

            it('should return true when timer is less than 2 seconds and it is my turn', () => {
                // Arrange
                timerSignal.set(TRANSITION_THRESHOLD - 1);
                playerTurnSignal.set(true);
                fixture.detectChanges();

                // Act
                const result = component.isInTransitionState();

                // Assert
                expect(result).toBeTrue();
            });

            it('should return false when timer is greater than 2 seconds', () => {
                // Arrange
                timerSignal.set(NON_TRANSITION_TIMER_VALUE);
                playerTurnSignal.set(true);
                fixture.detectChanges();

                // Act
                const result = component.isInTransitionState();

                // Assert
                expect(result).toBeFalse();
            });

            it('should return false when it is not my turn, regardless of timer', () => {
                // Arrange
                timerSignal.set(TRANSITION_THRESHOLD);
                playerTurnSignal.set(false);
                fixture.detectChanges();

                // Act
                const result = component.isInTransitionState();

                // Assert
                expect(result).toBeFalse();
            });
        });

        describe('onMouseDown with timer check', () => {
            it('should not call gameCanvasController.onMouseDown when in transition state', fakeAsync(() => {
                // Arrange
                const mockEvent = new MouseEvent('mousedown');
                timerSignal.set(TRANSITION_THRESHOLD);
                playerTurnSignal.set(true);

                // Setup private isInitializedSignal
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                (component as any).isInitializedSignal.set(true);

                // Instead of using setupCanvasReferences, directly spy on canHandleEvent
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                spyOn<any>(component, 'canHandleEvent').and.returnValue(true);

                // Act
                component.onMouseDown(mockEvent);
                tick();

                // Assert
                expect(gameControllerSpy.onMouseDown).not.toHaveBeenCalled();
            }));
        });

        describe('shouldProcessHover with timer check', () => {
            it('should return false when in transition state', () => {
                // Arrange
                const mockEvent = new MouseEvent('mousemove');
                timerSignal.set(TRANSITION_THRESHOLD);
                playerTurnSignal.set(true);
                playerMovementState = PlayerMovementState.Idle;

                // Mock canHandleEvent to return true
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                spyOn<any>(component, 'canHandleEvent').and.returnValue(true);
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                spyOn<any>(component, 'handleHoverEnd');

                // Act
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                const result = (component as any).shouldProcessHover(mockEvent);

                // Assert
                expect(result).toBeFalse();
                // eslint-disable-next-line @typescript-eslint/no-explicit-any
                expect((component as any).handleHoverEnd).toHaveBeenCalled();
            });
        });
    });
});

// Helper function to set up canvas references
function setupCanvasReferences(component: GameCanvasComponent, setupSpies = true): void {
    const mockCanvas = document.createElement('canvas');
    const mockElementRef = new ElementRef(mockCanvas);

    // Set all canvas references
    Object.defineProperties(component, {
        tilesCanvasRef: { value: mockElementRef },
        itemsCanvasRef: { value: mockElementRef },
        highlightCanvasRef: { value: mockElementRef },
        edgeHighlightCanvasRef: { value: mockElementRef },
        infoCanvasRef: { value: mockElementRef },
        pathCanvasRef: { value: mockElementRef },
        avatarCanvasRef: { value: mockElementRef },
        interactionCanvasRef: { value: mockElementRef },
    });

    // Set up spies only if requested
    if (setupSpies) {
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        spyOn<any>(component, 'isMouseOverCanvas').and.returnValue(true);
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        spyOn<any>(component, 'isEventTargetOnCanvas').and.returnValue(true);
    }
}
