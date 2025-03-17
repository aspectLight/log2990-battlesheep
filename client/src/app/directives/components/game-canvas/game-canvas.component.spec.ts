import { ElementRef } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { Position } from '@app/interfaces/game.interface';
import { GameCanvasControllerService } from '@app/services/game-canvas-controller.service';
import { GameCanvasRendererService } from '@app/services/game-canvas-renderer.service';
import { PossibleMovesHighlightService } from '@app/services/possible-moves-highlight.service';
import { GameCanvasComponent } from './game-canvas.component';

// Test constants
const TEST_VALUES = {
    singleDigitSeconds: 5,
    doubleDigitMinutes: 10,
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
} as const;

// Type for the signal used in tests
interface WritableSignal<T> {
    (): T;
    set: (value: T) => void;
}

// Interface pour accéder aux méthodes privées du composant
interface PrivateGameCanvasComponent {
    isInitializedSignal: WritableSignal<boolean>;
    hasCanvasReferences(): boolean;
    initializeCanvasLayers(): void;
    canHandleEvent(event: MouseEvent): boolean;
    getGridPosition(event: MouseEvent): Position;
    isMouseOverCanvas(event: MouseEvent): boolean;
    isEventTargetOnCanvas(event: MouseEvent, canvasRef: ElementRef<HTMLCanvasElement> | null): boolean;
}

describe('GameCanvasComponent', () => {
    let component: GameCanvasComponent;
    let privateComponent: PrivateGameCanvasComponent;
    let fixture: ComponentFixture<GameCanvasComponent>;
    let gameRendererSpy: jasmine.SpyObj<GameCanvasRendererService>;
    let gameControllerSpy: jasmine.SpyObj<GameCanvasControllerService>;
    let highlightMediatorSpy: jasmine.SpyObj<PossibleMovesHighlightService>;

    beforeEach(async () => {
        gameRendererSpy = jasmine.createSpyObj('GameCanvasRendererService', ['initializeCanvasLayers', 'isReady', 'getGridIndex']);
        gameControllerSpy = jasmine.createSpyObj('GameCanvasControllerService', ['onMouseDown']);
        highlightMediatorSpy = jasmine.createSpyObj('PossibleMovesHighlightService', ['initialize']);

        gameRendererSpy.initializeCanvasLayers.and.returnValue(Promise.resolve());
        gameRendererSpy.isReady.and.returnValue(true);
        gameRendererSpy.getGridIndex.and.returnValue({ row: 1, col: 1 } as Position);

        await TestBed.configureTestingModule({
            imports: [GameCanvasComponent],
            providers: [
                { provide: GameCanvasRendererService, useValue: gameRendererSpy },
                { provide: GameCanvasControllerService, useValue: gameControllerSpy },
                { provide: PossibleMovesHighlightService, useValue: highlightMediatorSpy },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(GameCanvasComponent);
        component = fixture.componentInstance;
        privateComponent = component as unknown as PrivateGameCanvasComponent;
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should initialize canvas layers after view init when canvas references exist', async () => {
        // Mock canvas references
        const mockCanvas = document.createElement('canvas');
        const mockElementRef = new ElementRef(mockCanvas);

        // Set all canvas references
        Object.defineProperties(component, {
            tilesCanvasRef: { value: mockElementRef },
            itemsCanvasRef: { value: mockElementRef },
            highlightCanvasRef: { value: mockElementRef },
            infoCanvasRef: { value: mockElementRef },
            pathCanvasRef: { value: mockElementRef },
            avatarCanvasRef: { value: mockElementRef },
            interactionCanvasRef: { value: mockElementRef },
        });

        // Mock private method to avoid null check issues
        spyOn(privateComponent, 'hasCanvasReferences').and.returnValue(true);

        // Mock the isInitializedSignal to capture when it's set
        const isInitializedSignalSpy = jasmine.createSpyObj('signal', ['set']);
        Object.defineProperty(privateComponent, 'isInitializedSignal', { value: isInitializedSignalSpy });

        component.ngAfterViewInit();

        // Wait for promise to resolve
        await fixture.whenStable();

        expect(gameRendererSpy.initializeCanvasLayers).toHaveBeenCalled();
        expect(isInitializedSignalSpy.set).toHaveBeenCalledWith(true);
        expect(highlightMediatorSpy.initialize).toHaveBeenCalled();
    });

    it('should initialize canvas layers and set initialized signal when promise resolves', async () => {
        // Create a mock for the canvas layers
        const mockCanvas = document.createElement('canvas');
        const mockElementRef = new ElementRef(mockCanvas);

        // Set all canvas references
        Object.defineProperties(component, {
            tilesCanvasRef: { value: mockElementRef },
            itemsCanvasRef: { value: mockElementRef },
            highlightCanvasRef: { value: mockElementRef },
            infoCanvasRef: { value: mockElementRef },
            pathCanvasRef: { value: mockElementRef },
            avatarCanvasRef: { value: mockElementRef },
            interactionCanvasRef: { value: mockElementRef },
        });

        // Create a deferred promise to control when it resolves
        let resolvePromise: (() => void) | undefined;
        const promise = new Promise<void>((resolve) => {
            resolvePromise = resolve;
        });

        // Set up the spy to return our controlled promise
        gameRendererSpy.initializeCanvasLayers.and.returnValue(promise);

        // Create a spy for the isInitializedSignal
        const isInitializedSignalSpy = jasmine.createSpyObj('signal', ['set']);
        Object.defineProperty(privateComponent, 'isInitializedSignal', { value: isInitializedSignalSpy });

        // Call the private method directly
        privateComponent.initializeCanvasLayers();

        // Verify that the promise hasn't resolved yet
        expect(isInitializedSignalSpy.set).not.toHaveBeenCalled();
        expect(highlightMediatorSpy.initialize).not.toHaveBeenCalled();

        // Resolve the promise
        if (resolvePromise) {
            resolvePromise();
        }

        // Wait for promise to resolve
        await fixture.whenStable();

        // Verify that the signal was set and initialize was called
        expect(isInitializedSignalSpy.set).toHaveBeenCalledWith(true);
        expect(highlightMediatorSpy.initialize).toHaveBeenCalled();
    });

    describe('Computed Properties', () => {
        it('should return correct isInitialized value', () => {
            // Create a spy for the isInitializedSignal
            const signalSpy = jasmine.createSpy('isInitializedSignal');
            signalSpy.and.returnValue(true);

            // Replace the isInitializedSignal with our spy
            Object.defineProperty(privateComponent, 'isInitializedSignal', { value: signalSpy });

            // Call the isInitialized computed property directly
            const result = component.isInitialized();
            expect(result).toBeTrue();
            expect(signalSpy).toHaveBeenCalled();
        });

        it('should return correct isLoading value', () => {
            // Test the isLoading computed property directly
            gameRendererSpy.isReady.and.returnValue(false);
            const result = component.isLoading();
            expect(result).toBeTrue();
            expect(gameRendererSpy.isReady).toHaveBeenCalled();
        });
    });

    it('should handle mouse down event when initialized and mouse is over canvas', () => {
        // Mock private methods directly
        spyOn(privateComponent, 'canHandleEvent').and.returnValue(true);
        spyOn(privateComponent, 'getGridPosition').and.returnValue({ row: 1, col: 1 });

        const mockEvent = new MouseEvent('mousedown');
        spyOn(mockEvent, 'preventDefault');

        component.onMouseDown(mockEvent);

        expect(gameControllerSpy.onMouseDown).toHaveBeenCalled();
        expect(mockEvent.preventDefault).toHaveBeenCalled();
    });

    it('should not handle mouse down event when canHandleEvent returns false', async () => {
        // Mock private methods directly
        spyOn(privateComponent, 'canHandleEvent').and.returnValue(false);

        const mockEvent = new MouseEvent('mousedown');
        await component.onMouseDown(mockEvent);

        expect(gameControllerSpy.onMouseDown).not.toHaveBeenCalled();
    });

    it('should prevent default on context menu', () => {
        const mockEvent = new MouseEvent('contextmenu');
        spyOn(mockEvent, 'preventDefault');

        const result = component.onContextMenu(mockEvent);

        expect(mockEvent.preventDefault).toHaveBeenCalled();
        expect(result).toBeFalse();
    });

    it('should not initialize canvas layers when canvas references do not exist', () => {
        spyOn(privateComponent, 'hasCanvasReferences').and.returnValue(false);
        spyOn(privateComponent, 'initializeCanvasLayers');

        component.ngAfterViewInit();

        expect(privateComponent.initializeCanvasLayers).not.toHaveBeenCalled();
    });

    it('should check if all canvas references exist', () => {
        // Create a mock canvas element
        const mockCanvas = document.createElement('canvas');
        const mockElementRef = new ElementRef(mockCanvas);

        // Set all canvas references
        Object.defineProperties(component, {
            tilesCanvasRef: { value: mockElementRef },
            itemsCanvasRef: { value: mockElementRef },
            highlightCanvasRef: { value: mockElementRef },
            infoCanvasRef: { value: mockElementRef },
            pathCanvasRef: { value: mockElementRef },
            avatarCanvasRef: { value: mockElementRef },
            interactionCanvasRef: { value: mockElementRef },
        });

        // Call the private method directly
        const result = privateComponent.hasCanvasReferences();

        expect(result).toBeTrue();
    });

    it('should return false if any canvas reference is missing', () => {
        // Create a mock canvas element
        const mockCanvas = document.createElement('canvas');
        const mockElementRef = new ElementRef(mockCanvas);

        // Set only some canvas references
        Object.defineProperties(component, {
            tilesCanvasRef: { value: mockElementRef },
            itemsCanvasRef: { value: mockElementRef },
            // Missing highlightCanvasRef
            infoCanvasRef: { value: mockElementRef },
            pathCanvasRef: { value: mockElementRef },
            avatarCanvasRef: { value: mockElementRef },
            interactionCanvasRef: { value: mockElementRef },
        });

        // Call the private method directly
        const result = privateComponent.hasCanvasReferences();

        expect(result).toBeFalse();
    });

    it('should check if event can be handled', () => {
        // Mock the canHandleEvent dependencies
        spyOn(component, 'isInitialized').and.returnValue(true);
        spyOn(privateComponent, 'isMouseOverCanvas').and.returnValue(true);

        const mockEvent = new MouseEvent('mousedown');
        const result = privateComponent.canHandleEvent(mockEvent);

        expect(result).toBeTrue();
        expect(privateComponent.isMouseOverCanvas).toHaveBeenCalledWith(mockEvent);
    });

    it('should return false if component is not initialized', () => {
        // Mock the canHandleEvent dependencies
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
        // Create a mock canvas element
        const mockCanvas = document.createElement('canvas');
        const mockElementRef = new ElementRef(mockCanvas);

        // Set all canvas references
        Object.defineProperties(component, {
            tilesCanvasRef: { value: mockElementRef },
            itemsCanvasRef: { value: mockElementRef },
            highlightCanvasRef: { value: mockElementRef },
            infoCanvasRef: { value: mockElementRef },
            pathCanvasRef: { value: mockElementRef },
            avatarCanvasRef: { value: mockElementRef },
            interactionCanvasRef: { value: mockElementRef },
        });

        // Mock the isEventTargetOnCanvas method to return true for one of the canvases
        const isEventTargetOnCanvasSpy = spyOn(privateComponent, 'isEventTargetOnCanvas');

        // First call returns true (for interactionCanvasRef)
        isEventTargetOnCanvasSpy.and.returnValue(true);

        const mockEvent = new MouseEvent('mousedown');
        const result = privateComponent.isMouseOverCanvas(mockEvent);

        expect(result).toBeTrue();
        // It should stop checking after finding the first true result
        expect(privateComponent.isEventTargetOnCanvas).toHaveBeenCalledTimes(1);
    });

    it('should return false if mouse is not over any canvas', () => {
        // Create a mock canvas element
        const mockCanvas = document.createElement('canvas');
        const mockElementRef = new ElementRef(mockCanvas);

        // Set all canvas references
        Object.defineProperties(component, {
            tilesCanvasRef: { value: mockElementRef },
            itemsCanvasRef: { value: mockElementRef },
            highlightCanvasRef: { value: mockElementRef },
            infoCanvasRef: { value: mockElementRef },
            pathCanvasRef: { value: mockElementRef },
            avatarCanvasRef: { value: mockElementRef },
            interactionCanvasRef: { value: mockElementRef },
        });

        // Mock the isEventTargetOnCanvas method to always return false
        spyOn(privateComponent, 'isEventTargetOnCanvas').and.returnValue(false);

        const mockEvent = new MouseEvent('mousedown');
        const result = privateComponent.isMouseOverCanvas(mockEvent);

        expect(result).toBeFalse();
        // It should check all canvases
        const expectedCallCount = 7; // Number of canvas references
        expect(privateComponent.isEventTargetOnCanvas).toHaveBeenCalledTimes(expectedCallCount);
    });

    it('should check if event target is on canvas', () => {
        const mockCanvas = document.createElement('canvas');
        // Set up canvas dimensions
        Object.defineProperty(mockCanvas, 'getBoundingClientRect', {
            value: () => TEST_VALUES.canvasBounds,
        });

        const mockElementRef = new ElementRef(mockCanvas);
        const mockEvent = new MouseEvent('mousedown', {
            clientX: TEST_VALUES.mousePosition.inside.x,
            clientY: TEST_VALUES.mousePosition.inside.y,
        });

        const result = privateComponent.isEventTargetOnCanvas(mockEvent, mockElementRef);

        expect(result).toBeTrue();
    });

    it('should return false if event target is outside canvas bounds', () => {
        const mockCanvas = document.createElement('canvas');
        // Set up canvas dimensions
        Object.defineProperty(mockCanvas, 'getBoundingClientRect', {
            value: () => TEST_VALUES.canvasBounds,
        });

        const mockElementRef = new ElementRef(mockCanvas);
        const mockEvent = new MouseEvent('mousedown', {
            clientX: TEST_VALUES.mousePosition.outside.x,
            clientY: TEST_VALUES.mousePosition.inside.y,
        }); // X is outside bounds

        const result = privateComponent.isEventTargetOnCanvas(mockEvent, mockElementRef);

        expect(result).toBeFalse();
    });

    it('should return false if canvas reference is null', () => {
        const mockEvent = new MouseEvent('mousedown');

        const result = privateComponent.isEventTargetOnCanvas(mockEvent, null);

        expect(result).toBeFalse();
    });

    it('should test the isInitialized signal directly', () => {
        // Access the private isInitializedSignal
        const isInitializedSignal = privateComponent.isInitializedSignal;

        // Test the initial value
        expect(isInitializedSignal()).toBeFalse();

        // Set the value to true
        isInitializedSignal.set(true);

        // Test the updated value
        expect(isInitializedSignal()).toBeTrue();

        // Reset for other tests
        isInitializedSignal.set(false);
    });

    it('should test the inject methods', () => {
        // Verify that the injected services are correctly assigned
        expect(component.gameRenderer).toBe(gameRendererSpy);
        expect(component.gameCanvasController).toBe(gameControllerSpy);
        expect(component.highlightMediator).toBe(highlightMediatorSpy);
    });
});
