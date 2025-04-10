/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable max-lines */
/* import { ElementRef, provideZoneChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { PlayerMovementState } from '@app/enums/game.enum';
import { Position } from '@app/interfaces/game.interface';
import { DebugModeStateService } from '@app/services/debug-mode-state/debug-mode-state.service';
import { GameCanvasControllerService } from '@app/services/game-canvas-controller/game-canvas-controller.service';
import { GameCanvasRendererService } from '@app/services/game-canvas-renderer/game-canvas-renderer.service';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { HoverPathService } from '@app/services/hover-path/hover-path.service';
import { PossibleMovesHighlightService } from '@app/services/possible-moves-highlight/possible-moves-highlight.service';
import { GameCanvasComponent } from './game-canvas.component';

// Test position constant
const TEST_POSITION: Position = { row: 2, col: 3 };

// Type for the signal used in tests
interface WritableSignal<T> {
    (): T;
    set: (value: T) => void;
}

// Interface to access private component methods
interface PrivateGameCanvasComponent {
    isInitializedSignal: WritableSignal<boolean>;
    lastHoverPosition: Position | null;
    hasCanvasReferences(): boolean;
    initializeCanvasLayers(): void;
    canHandleEvent(event: MouseEvent): boolean;
    getGridPosition(event: MouseEvent): Position;
    isMouseOverCanvas(event: MouseEvent): boolean;
    isEventTargetOnCanvas(event: MouseEvent, canvasRef: ElementRef<HTMLCanvasElement> | null): boolean;
}

fdescribe('GameCanvasComponent', () => {
    let component: GameCanvasComponent;
    let privateComponent: PrivateGameCanvasComponent;
    let fixture: ComponentFixture<GameCanvasComponent>;
    let gameRendererSpy: jasmine.SpyObj<GameCanvasRendererService>;
    let gameControllerSpy: jasmine.SpyObj<GameCanvasControllerService>;
    let highlightMediatorSpy: jasmine.SpyObj<PossibleMovesHighlightService>;
    let debugModeServiceSpy: jasmine.SpyObj<DebugModeStateService>;
    let gameStateServiceSpy: jasmine.SpyObj<GameStateService>;
    let hoverPathServiceSpy: jasmine.SpyObj<HoverPathService>;

    beforeEach(async () => {
        gameRendererSpy = jasmine.createSpyObj('GameCanvasRendererService', ['initializeCanvasLayers', 'isReady', 'getGridIndex']);
        gameControllerSpy = jasmine.createSpyObj('GameCanvasControllerService', ['onMouseDown'], {
            movementState: jasmine.createSpy('movementState').and.returnValue(PlayerMovementState.Idle),
        });
        highlightMediatorSpy = jasmine.createSpyObj('PossibleMovesHighlightService', ['initialize']);
        debugModeServiceSpy = jasmine.createSpyObj('DebugModeStateService', ['toggleDebugMode']);
        gameStateServiceSpy = jasmine.createSpyObj('GameStateService', ['isMyTurn']);
        hoverPathServiceSpy = jasmine.createSpyObj('HoverPathService', ['onHover', 'onHoverEnd']);

        gameRendererSpy.initializeCanvasLayers.and.returnValue(Promise.resolve());
        gameRendererSpy.isReady.and.returnValue(true);
        gameRendererSpy.getGridIndex.and.returnValue({ row: 1, col: 1 } as Position);
        gameStateServiceSpy.isMyTurn.and.returnValue(true);

        await TestBed.configureTestingModule({
            imports: [GameCanvasComponent],
            providers: [
                { provide: GameCanvasRendererService, useValue: gameRendererSpy },
                { provide: GameCanvasControllerService, useValue: gameControllerSpy },
                { provide: PossibleMovesHighlightService, useValue: highlightMediatorSpy },
                { provide: DebugModeStateService, useValue: debugModeServiceSpy },
                { provide: GameStateService, useValue: gameStateServiceSpy },
                { provide: HoverPathService, useValue: hoverPathServiceSpy },
                provideZoneChangeDetection({ eventCoalescing: false }),
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(GameCanvasComponent);
        component = fixture.componentInstance;
        privateComponent = component as any;
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should initialize canvas layers after view init when canvas references exist', fakeAsync(() => {
        // Mock canvas references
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

        // Mock private method to avoid null check issues
        spyOn(privateComponent, 'hasCanvasReferences').and.returnValue(true);

        // Spy on the isInitializedSignal
        const isInitializedSignalSpy = jasmine.createSpyObj('signal', ['set']);
        Object.defineProperty(privateComponent, 'isInitializedSignal', { value: isInitializedSignalSpy });

        // Setup resolved promise
        gameRendererSpy.initializeCanvasLayers.and.returnValue(Promise.resolve());

        component.ngAfterViewInit();

        // Simulate time passage for promises to resolve
        tick();

        expect(gameRendererSpy.initializeCanvasLayers).toHaveBeenCalled();
        expect(isInitializedSignalSpy.set).toHaveBeenCalledWith(true);
        expect(highlightMediatorSpy.initialize).toHaveBeenCalled();
    }));

    describe('Mouse Interactions', () => {
        it('should handle mouse down event when initialized and mouse is over canvas', () => {
            // Set up private methods
            spyOn(privateComponent, 'canHandleEvent').and.returnValue(true);
            spyOn(privateComponent, 'getGridPosition').and.returnValue({ row: 1, col: 1 });

            const mockEvent = new MouseEvent('mousedown');
            spyOn(mockEvent, 'preventDefault');

            component.onMouseDown(mockEvent);

            expect(gameControllerSpy.onMouseDown).toHaveBeenCalled();
            expect(mockEvent.preventDefault).toHaveBeenCalled();
        });

        it('should not handle mouse down event when canHandleEvent returns false', () => {
            spyOn(privateComponent, 'canHandleEvent').and.returnValue(false);

            const mockEvent = new MouseEvent('mousedown');
            spyOn(mockEvent, 'preventDefault');

            component.onMouseDown(mockEvent);

            expect(gameControllerSpy.onMouseDown).not.toHaveBeenCalled();
            expect(mockEvent.preventDefault).not.toHaveBeenCalled();
        });

        it('should handle mouse move event when it is player turn and mouse is over canvas', () => {
            // Set up test conditions
            gameStateServiceSpy.isMyTurn.and.returnValue(true);
            spyOn(privateComponent, 'canHandleEvent').and.returnValue(true);
            spyOn(privateComponent, 'getGridPosition').and.returnValue({ row: 2, col: 3 });

            const mockEvent = new MouseEvent('mousemove');

            // Ensure lastHoverPosition is null initially
            privateComponent.lastHoverPosition = null;

            // Call the method
            component.onMouseMove(mockEvent);

            // Verify correct behavior
            expect(hoverPathServiceSpy.onHover).toHaveBeenCalledWith({ row: 2, col: 3 });
            expect(privateComponent.lastHoverPosition).toEqual(
                jasmine.objectContaining({
                    row: 2,
                    col: 3,
                }),
            );
        });

        it('should handle hover over different position and update lastHoverPosition', () => {
            // Set up test conditions
            gameStateServiceSpy.isMyTurn.and.returnValue(true);
            spyOn(privateComponent, 'canHandleEvent').and.returnValue(true);

            // Set initial hover position
            privateComponent.lastHoverPosition = { row: 1, col: 1 };

            // Setup new position
            spyOn(privateComponent, 'getGridPosition').and.returnValue({ row: 2, col: 2 });

            const mockEvent = new MouseEvent('mousemove');

            // Call the method
            component.onMouseMove(mockEvent);

            // Verify position was updated and onHover called
            expect(hoverPathServiceSpy.onHover).toHaveBeenCalledWith({ row: 2, col: 2 });
            expect(privateComponent.lastHoverPosition).toEqual(
                jasmine.objectContaining({
                    row: 2,
                    col: 2,
                }),
            );
        });

        it('should not trigger hover events when hovering over the same position', () => {
            // Set up test conditions
            gameStateServiceSpy.isMyTurn.and.returnValue(true);
            spyOn(privateComponent, 'canHandleEvent').and.returnValue(true);

            // Set initial hover position
            privateComponent.lastHoverPosition = { row: 1, col: 1 };

            // Return same position
            spyOn(privateComponent, 'getGridPosition').and.returnValue({ row: 1, col: 1 });

            const mockEvent = new MouseEvent('mousemove');

            // Call the method
            component.onMouseMove(mockEvent);

            // Verify onHover is not called again for the same position
            expect(hoverPathServiceSpy.onHover).not.toHaveBeenCalled();
            expect(privateComponent.lastHoverPosition).toEqual(
                jasmine.objectContaining({
                    row: 1,
                    col: 1,
                }),
            );
        });

        it('should not trigger hover when not player turn', () => {
            // Set up test conditions
            gameStateServiceSpy.isMyTurn.and.returnValue(false);
            spyOn(privateComponent, 'canHandleEvent').and.returnValue(true);

            // Set initial hover position to verify it's reset
            privateComponent.lastHoverPosition = { row: 1, col: 1 };

            const mockEvent = new MouseEvent('mousemove');

            // Call the method
            component.onMouseMove(mockEvent);

            // Verify hover state is cleared
            expect(hoverPathServiceSpy.onHoverEnd).toHaveBeenCalled();
            expect(privateComponent.lastHoverPosition).toBeNull();
        });

        it('should not trigger hover when player is moving', () => {
            // Set up test conditions
            gameStateServiceSpy.isMyTurn.and.returnValue(true);
            (gameControllerSpy.movementState as jasmine.Spy).and.returnValue(PlayerMovementState.Moving);
            spyOn(privateComponent, 'canHandleEvent').and.returnValue(true);

            // Set initial hover position to verify it's reset
            privateComponent.lastHoverPosition = { row: 1, col: 1 };

            const mockEvent = new MouseEvent('mousemove');

            // Call the method
            component.onMouseMove(mockEvent);

            // Verify hover state is cleared
            expect(hoverPathServiceSpy.onHoverEnd).toHaveBeenCalled();
            expect(privateComponent.lastHoverPosition).toBeNull();
        });

        it('should clear hover state when mouse leaves canvas', () => {
            // Set up initial hover position
            privateComponent.lastHoverPosition = { row: 1, col: 1 };

            // Call the method
            component.onMouseLeave();

            // Verify hover state is cleared
            expect(hoverPathServiceSpy.onHoverEnd).toHaveBeenCalled();
            expect(privateComponent.lastHoverPosition).toBeNull();
        });

        it('should not call onHoverEnd when lastHoverPosition is already null', () => {
            // Set initial hover position to null
            privateComponent.lastHoverPosition = null;

            // Call the method
            component.onMouseLeave();

            // Verify onHoverEnd is not called
            expect(hoverPathServiceSpy.onHoverEnd).not.toHaveBeenCalled();
        });

        it('should update hover position on mousemove', () => {
            const event = new MouseEvent('mousemove');

            // Mock the required methods
            spyOn(privateComponent, 'getGridPosition').and.returnValue(TEST_POSITION);
            spyOn(privateComponent, 'canHandleEvent').and.returnValue(true);
            gameStateServiceSpy.isMyTurn.and.returnValue(true);

            // Trigger mousemove event
            component.onMouseMove(event);

            // Verify hover position is updated with proper type assertion
            expect(privateComponent.lastHoverPosition).toEqual(jasmine.objectContaining(TEST_POSITION));
        });
    });

    it('should prevent default on context menu', () => {
        const mockEvent = new MouseEvent('contextmenu');
        spyOn(mockEvent, 'preventDefault');

        const result = component.onContextMenu(mockEvent);

        expect(mockEvent.preventDefault).toHaveBeenCalled();
        expect(result).toBeFalse();
    });

    describe('Debug Mode Keydown', () => {
        it('should toggle debug mode when "d" key pressed and component is initialized', () => {
            // Simulate initialized component
            spyOn(component, 'isInitialized').and.returnValue(true);

            const event = new KeyboardEvent('keydown', { key: 'd' });
            spyOn(event, 'preventDefault');

            component.onKeyDown(event);

            expect(debugModeServiceSpy.toggleDebugMode).toHaveBeenCalled();
            expect(event.preventDefault).toHaveBeenCalled();
        });

        it('should not toggle debug mode when key pressed is not "d"', () => {
            // Simulate initialized component
            spyOn(component, 'isInitialized').and.returnValue(true);

            const event = new KeyboardEvent('keydown', { key: 'a' });
            spyOn(event, 'preventDefault');

            component.onKeyDown(event);

            expect(debugModeServiceSpy.toggleDebugMode).not.toHaveBeenCalled();
            expect(event.preventDefault).not.toHaveBeenCalled();
        });

        it('should not toggle debug mode when "d" key pressed but component is not initialized', () => {
            // Simulate uninitialized component
            spyOn(component, 'isInitialized').and.returnValue(false);

            const event = new KeyboardEvent('keydown', { key: 'd' });
            spyOn(event, 'preventDefault');

            component.onKeyDown(event);

            expect(debugModeServiceSpy.toggleDebugMode).not.toHaveBeenCalled();
            expect(event.preventDefault).not.toHaveBeenCalled();
        });
    });

    describe('Canvas Event Handling', () => {
        it('should check if event can be handled', () => {
            spyOn(component, 'isInitialized').and.returnValue(true);
            spyOn(privateComponent, 'isMouseOverCanvas').and.returnValue(true);

            const mockEvent = new MouseEvent('mousedown');
            const result = privateComponent.canHandleEvent(mockEvent);

            expect(result).toBeTrue();
            expect(privateComponent.isMouseOverCanvas).toHaveBeenCalledWith(mockEvent);
        });

        it('should return false if component is not initialized', () => {
            spyOn(component, 'isInitialized').and.returnValue(false);
            spyOn(privateComponent, 'isMouseOverCanvas').and.returnValue(true);

            const mockEvent = new MouseEvent('mousedown');
            const result = privateComponent.canHandleEvent(mockEvent);

            expect(result).toBeFalse();
            expect(privateComponent.isMouseOverCanvas).not.toHaveBeenCalled();
        });

        it('should get grid position from renderer', () => {
            const clientX = 100;
            const clientY = 200;
            const mockEvent = new MouseEvent('mousedown', { clientX, clientY });

            const result = privateComponent.getGridPosition(mockEvent);

            expect(gameRendererSpy.getGridIndex).toHaveBeenCalledWith(clientX, clientY);
            expect(result).toEqual({ row: 1, col: 1 });
        });

        it('should check if mouse is over any canvas', () => {
            const mockCanvas = document.createElement('canvas');
            const mockElementRef = new ElementRef(mockCanvas);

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

            const isEventTargetOnCanvasSpy = spyOn(privateComponent, 'isEventTargetOnCanvas');
            // Return true on first check
            isEventTargetOnCanvasSpy.and.returnValue(true);

            const mockEvent = new MouseEvent('mousedown');
            const result = privateComponent.isMouseOverCanvas(mockEvent);

            expect(result).toBeTrue();
            expect(privateComponent.isEventTargetOnCanvas).toHaveBeenCalledTimes(1);
        });
    });
});
*/
