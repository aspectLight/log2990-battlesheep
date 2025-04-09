// import { ElementRef } from '@angular/core';
// import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
// import { Position } from '@app/interfaces/game.interface';
// import { DebugModeStateService } from '@app/services/debug-mode-state/debug-mode-state.service';
// import { GameCanvasControllerService } from '@app/services/game-canvas-controller/game-canvas-controller.service';
// import { GameCanvasRendererService } from '@app/services/game-canvas-renderer.service';
// import { PossibleMovesHighlightService } from '@app/services/possible-moves-highlight.service';
// import { GameCanvasComponent } from './game-canvas.component';

// // Test constants
// const TEST_VALUES = {
//     singleDigitSeconds: 5,
//     doubleDigitMinutes: 10,
//     canvasBounds: {
//         left: 10,
//         right: 110,
//         top: 20,
//         bottom: 120,
//     },
//     mousePosition: {
//         inside: { x: 50, y: 60 },
//         outside: { x: 5, y: 60 },
//     },
// } as const;

// // Type for the signal used in tests
// interface WritableSignal<T> {
//     (): T;
//     set: (value: T) => void;
// }

// // Interface pour accéder aux méthodes privées du composant
// interface PrivateGameCanvasComponent {
//     isInitializedSignal: WritableSignal<boolean>;
//     hasCanvasReferences(): boolean;
//     initializeCanvasLayers(): void;
//     canHandleEvent(event: MouseEvent): boolean;
//     getGridPosition(event: MouseEvent): Position;
//     isMouseOverCanvas(event: MouseEvent): boolean;
//     isEventTargetOnCanvas(event: MouseEvent, canvasRef: ElementRef<HTMLCanvasElement> | null): boolean;
// }

// describe('GameCanvasComponent', () => {
//     let component: GameCanvasComponent;
//     let privateComponent: PrivateGameCanvasComponent;
//     let fixture: ComponentFixture<GameCanvasComponent>;
//     let gameRendererSpy: jasmine.SpyObj<GameCanvasRendererService>;
//     let gameControllerSpy: jasmine.SpyObj<GameCanvasControllerService>;
//     let highlightMediatorSpy: jasmine.SpyObj<PossibleMovesHighlightService>;
//     let debugModeServiceSpy: jasmine.SpyObj<DebugModeStateService>;

//     beforeEach(async () => {
//         gameRendererSpy = jasmine.createSpyObj('GameCanvasRendererService', ['initializeCanvasLayers', 'isReady', 'getGridIndex']);
//         gameControllerSpy = jasmine.createSpyObj('GameCanvasControllerService', ['onMouseDown']);
//         highlightMediatorSpy = jasmine.createSpyObj('PossibleMovesHighlightService', ['initialize']);
//         debugModeServiceSpy = jasmine.createSpyObj('DebugModeStateService', ['toggleDebugMode']);

//         gameRendererSpy.initializeCanvasLayers.and.returnValue(Promise.resolve());
//         gameRendererSpy.isReady.and.returnValue(true);
//         gameRendererSpy.getGridIndex.and.returnValue({ row: 1, col: 1 } as Position);

//         await TestBed.configureTestingModule({
//             imports: [GameCanvasComponent],
//             providers: [
//                 { provide: GameCanvasRendererService, useValue: gameRendererSpy },
//                 { provide: GameCanvasControllerService, useValue: gameControllerSpy },
//                 { provide: PossibleMovesHighlightService, useValue: highlightMediatorSpy },
//                 { provide: DebugModeStateService, useValue: debugModeServiceSpy },
//             ],
//         }).compileComponents();

//         fixture = TestBed.createComponent(GameCanvasComponent);
//         component = fixture.componentInstance;
//         privateComponent = component as unknown as PrivateGameCanvasComponent;
//     });

//     it('should create', () => {
//         expect(component).toBeTruthy();
//     });

//     it('should initialize canvas layers after view init when canvas references exist', fakeAsync(() => {
//         // Mock canvas references
//         const mockCanvas = document.createElement('canvas');
//         const mockElementRef = new ElementRef(mockCanvas);

//         // Set all canvas references
//         Object.defineProperties(component, {
//             tilesCanvasRef: { value: mockElementRef },
//             itemsCanvasRef: { value: mockElementRef },
//             highlightCanvasRef: { value: mockElementRef },
//             infoCanvasRef: { value: mockElementRef },
//             pathCanvasRef: { value: mockElementRef },
//             avatarCanvasRef: { value: mockElementRef },
//             interactionCanvasRef: { value: mockElementRef },
//         });

//         // Mock private method to éviter les problèmes de vérification de nullité
//         spyOn(privateComponent, 'hasCanvasReferences').and.returnValue(true);

//         // Spy sur le signal isInitializedSignal
//         const isInitializedSignalSpy = jasmine.createSpyObj('signal', ['set']);
//         Object.defineProperty(privateComponent, 'isInitializedSignal', { value: isInitializedSignalSpy });

//         // Setup d'une promesse résolue
//         gameRendererSpy.initializeCanvasLayers.and.returnValue(Promise.resolve());

//         component.ngAfterViewInit();

//         // Simuler le passage du temps pour que les promesses se résolvent
//         tick();

//         expect(gameRendererSpy.initializeCanvasLayers).toHaveBeenCalled();
//         expect(isInitializedSignalSpy.set).toHaveBeenCalledWith(true);
//         expect(highlightMediatorSpy.initialize).toHaveBeenCalled();
//     }));

//     it('should initialize canvas layers and set initialized signal when promise resolves', fakeAsync(() => {
//         // Création d'un mock pour les canvas
//         const mockCanvas = document.createElement('canvas');
//         const mockElementRef = new ElementRef(mockCanvas);

//         // Définition de toutes les références
//         Object.defineProperties(component, {
//             tilesCanvasRef: { value: mockElementRef },
//             itemsCanvasRef: { value: mockElementRef },
//             highlightCanvasRef: { value: mockElementRef },
//             infoCanvasRef: { value: mockElementRef },
//             pathCanvasRef: { value: mockElementRef },
//             avatarCanvasRef: { value: mockElementRef },
//             interactionCanvasRef: { value: mockElementRef },
//         });

//         // Création d'un spy pour le signal isInitializedSignal
//         const isInitializedSignalSpy = jasmine.createSpyObj('signal', ['set']);
//         Object.defineProperty(privateComponent, 'isInitializedSignal', { value: isInitializedSignalSpy });

//         // Setup d'une promesse résolue
//         gameRendererSpy.initializeCanvasLayers.and.returnValue(Promise.resolve());

//         // Appel direct de la méthode privée
//         privateComponent.initializeCanvasLayers();

//         // Avant tick(), les callbacks de la promesse ne doivent pas encore être appelés
//         expect(isInitializedSignalSpy.set).not.toHaveBeenCalled();
//         expect(highlightMediatorSpy.initialize).not.toHaveBeenCalled();

//         // Simuler le passage du temps
//         tick();

//         // Vérifier que le signal a été mis à jour et initialize() a été appelé
//         expect(isInitializedSignalSpy.set).toHaveBeenCalledWith(true);
//         expect(highlightMediatorSpy.initialize).toHaveBeenCalled();
//     }));

//     describe('Computed Properties', () => {
//         it('should return correct isInitialized value', () => {
//             // Création d'un spy pour le signal isInitializedSignal
//             const signalSpy = jasmine.createSpy('isInitializedSignal');
//             signalSpy.and.returnValue(true);

//             // Remplacer isInitializedSignal par le spy
//             Object.defineProperty(privateComponent, 'isInitializedSignal', { value: signalSpy });

//             const result = component.isInitialized();
//             expect(result).toBeTrue();
//             expect(signalSpy).toHaveBeenCalled();
//         });

//         it('should return correct isLoading value', () => {
//             gameRendererSpy.isReady.and.returnValue(false);
//             const result = component.isLoading();
//             expect(result).toBeTrue();
//             expect(gameRendererSpy.isReady).toHaveBeenCalled();
//         });
//     });

//     it('should handle mouse down event when initialized and mouse is over canvas', () => {
//         // Simulation des méthodes privées
//         spyOn(privateComponent, 'canHandleEvent').and.returnValue(true);
//         spyOn(privateComponent, 'getGridPosition').and.returnValue({ row: 1, col: 1 });

//         const mockEvent = new MouseEvent('mousedown');
//         spyOn(mockEvent, 'preventDefault');

//         component.onMouseDown(mockEvent);

//         expect(gameControllerSpy.onMouseDown).toHaveBeenCalled();
//         expect(mockEvent.preventDefault).toHaveBeenCalled();
//     });

//     it('should not handle mouse down event when canHandleEvent returns false', async () => {
//         spyOn(privateComponent, 'canHandleEvent').and.returnValue(false);

//         const mockEvent = new MouseEvent('mousedown');
//         await component.onMouseDown(mockEvent);

//         expect(gameControllerSpy.onMouseDown).not.toHaveBeenCalled();
//     });

//     it('should prevent default on context menu', () => {
//         const mockEvent = new MouseEvent('contextmenu');
//         spyOn(mockEvent, 'preventDefault');

//         const result = component.onContextMenu(mockEvent);

//         expect(mockEvent.preventDefault).toHaveBeenCalled();
//         expect(result).toBeFalse();
//     });

//     it('should not initialize canvas layers when canvas references do not exist', () => {
//         spyOn(privateComponent, 'hasCanvasReferences').and.returnValue(false);
//         spyOn(privateComponent, 'initializeCanvasLayers');

//         component.ngAfterViewInit();

//         expect(privateComponent.initializeCanvasLayers).not.toHaveBeenCalled();
//     });

//     it('should check if all canvas references exist', () => {
//         const mockCanvas = document.createElement('canvas');
//         const mockElementRef = new ElementRef(mockCanvas);

//         Object.defineProperties(component, {
//             tilesCanvasRef: { value: mockElementRef },
//             itemsCanvasRef: { value: mockElementRef },
//             highlightCanvasRef: { value: mockElementRef },
//             infoCanvasRef: { value: mockElementRef },
//             pathCanvasRef: { value: mockElementRef },
//             avatarCanvasRef: { value: mockElementRef },
//             interactionCanvasRef: { value: mockElementRef },
//         });

//         const result = privateComponent.hasCanvasReferences();

//         expect(result).toBeTrue();
//     });

//     it('should return false if any canvas reference is missing', () => {
//         const mockCanvas = document.createElement('canvas');
//         const mockElementRef = new ElementRef(mockCanvas);

//         // Définir seulement certaines références
//         Object.defineProperties(component, {
//             tilesCanvasRef: { value: mockElementRef },
//             itemsCanvasRef: { value: mockElementRef },
//             // highlightCanvasRef manquant
//             infoCanvasRef: { value: mockElementRef },
//             pathCanvasRef: { value: mockElementRef },
//             avatarCanvasRef: { value: mockElementRef },
//             interactionCanvasRef: { value: mockElementRef },
//         });

//         const result = privateComponent.hasCanvasReferences();

//         expect(result).toBeFalse();
//     });

//     it('should check if event can be handled', () => {
//         spyOn(component, 'isInitialized').and.returnValue(true);
//         spyOn(privateComponent, 'isMouseOverCanvas').and.returnValue(true);

//         const mockEvent = new MouseEvent('mousedown');
//         const result = privateComponent.canHandleEvent(mockEvent);

//         expect(result).toBeTrue();
//         expect(privateComponent.isMouseOverCanvas).toHaveBeenCalledWith(mockEvent);
//     });

//     it('should return false if component is not initialized', () => {
//         spyOn(component, 'isInitialized').and.returnValue(false);
//         spyOn(privateComponent, 'isMouseOverCanvas').and.returnValue(true);

//         const mockEvent = new MouseEvent('mousedown');
//         const result = privateComponent.canHandleEvent(mockEvent);

//         expect(result).toBeFalse();
//         expect(privateComponent.isMouseOverCanvas).not.toHaveBeenCalled();
//     });

//     it('should get grid position from renderer', () => {
//         const clientX = 100;
//         const clientY = 200;
//         const mockEvent = new MouseEvent('mousedown', { clientX, clientY });

//         const result = privateComponent.getGridPosition(mockEvent);

//         expect(gameRendererSpy.getGridIndex).toHaveBeenCalledWith(clientX, clientY);
//         expect(result).toEqual({ row: 1, col: 1 });
//     });

//     it('should check if mouse is over any canvas', () => {
//         const mockCanvas = document.createElement('canvas');
//         const mockElementRef = new ElementRef(mockCanvas);

//         Object.defineProperties(component, {
//             tilesCanvasRef: { value: mockElementRef },
//             itemsCanvasRef: { value: mockElementRef },
//             highlightCanvasRef: { value: mockElementRef },
//             infoCanvasRef: { value: mockElementRef },
//             pathCanvasRef: { value: mockElementRef },
//             avatarCanvasRef: { value: mockElementRef },
//             interactionCanvasRef: { value: mockElementRef },
//         });

//         const isEventTargetOnCanvasSpy = spyOn(privateComponent, 'isEventTargetOnCanvas');
//         // Retourner true dès la première vérification
//         isEventTargetOnCanvasSpy.and.returnValue(true);

//         const mockEvent = new MouseEvent('mousedown');
//         const result = privateComponent.isMouseOverCanvas(mockEvent);

//         expect(result).toBeTrue();
//         expect(privateComponent.isEventTargetOnCanvas).toHaveBeenCalledTimes(1);
//     });

//     it('should return false if mouse is not over any canvas', () => {
//         const mockCanvas = document.createElement('canvas');
//         const mockElementRef = new ElementRef(mockCanvas);

//         Object.defineProperties(component, {
//             tilesCanvasRef: { value: mockElementRef },
//             itemsCanvasRef: { value: mockElementRef },
//             highlightCanvasRef: { value: mockElementRef },
//             infoCanvasRef: { value: mockElementRef },
//             pathCanvasRef: { value: mockElementRef },
//             avatarCanvasRef: { value: mockElementRef },
//             interactionCanvasRef: { value: mockElementRef },
//         });

//         spyOn(privateComponent, 'isEventTargetOnCanvas').and.returnValue(false);

//         const mockEvent = new MouseEvent('mousedown');
//         const result = privateComponent.isMouseOverCanvas(mockEvent);

//         expect(result).toBeFalse();
//         const expectedCallCount = 7;
//         expect(privateComponent.isEventTargetOnCanvas).toHaveBeenCalledTimes(expectedCallCount);
//     });

//     it('should check if event target is on canvas', () => {
//         const mockCanvas = document.createElement('canvas');
//         Object.defineProperty(mockCanvas, 'getBoundingClientRect', {
//             value: () => TEST_VALUES.canvasBounds,
//         });

//         const mockElementRef = new ElementRef(mockCanvas);
//         const mockEvent = new MouseEvent('mousedown', {
//             clientX: TEST_VALUES.mousePosition.inside.x,
//             clientY: TEST_VALUES.mousePosition.inside.y,
//         });

//         const result = privateComponent.isEventTargetOnCanvas(mockEvent, mockElementRef);

//         expect(result).toBeTrue();
//     });

//     it('should return false if event target is outside canvas bounds', () => {
//         const mockCanvas = document.createElement('canvas');
//         Object.defineProperty(mockCanvas, 'getBoundingClientRect', {
//             value: () => TEST_VALUES.canvasBounds,
//         });

//         const mockElementRef = new ElementRef(mockCanvas);
//         const mockEvent = new MouseEvent('mousedown', {
//             clientX: TEST_VALUES.mousePosition.outside.x,
//             clientY: TEST_VALUES.mousePosition.inside.y,
//         });

//         const result = privateComponent.isEventTargetOnCanvas(mockEvent, mockElementRef);

//         expect(result).toBeFalse();
//     });

//     it('should return false if canvas reference is null', () => {
//         const mockEvent = new MouseEvent('mousedown');

//         const result = privateComponent.isEventTargetOnCanvas(mockEvent, null);

//         expect(result).toBeFalse();
//     });

//     it('should test the isInitialized signal directly', () => {
//         // Accéder directement au signal isInitializedSignal
//         const isInitializedSignal = privateComponent.isInitializedSignal;

//         expect(isInitializedSignal()).toBeFalse();

//         isInitializedSignal.set(true);

//         expect(isInitializedSignal()).toBeTrue();

//         // Réinitialisation pour les autres tests
//         isInitializedSignal.set(false);
//     });

//     it('should test the inject methods', () => {
//         expect(component.gameRenderer).toBe(gameRendererSpy);
//         expect(component.gameCanvasController).toBe(gameControllerSpy);
//         expect(component.highlightMediator).toBe(highlightMediatorSpy);
//     });

//     describe('Debug Mode Keydown', () => {
//         it('should toggle debug mode when "d" key pressed and component is initialized', () => {
//             // Simuler un composant initialisé
//             privateComponent.isInitializedSignal.set(true);

//             const event = new KeyboardEvent('keydown', { key: 'd' });
//             spyOn(event, 'preventDefault');

//             component.onKeyDown(event);

//             expect(debugModeServiceSpy.toggleDebugMode).toHaveBeenCalled();
//             expect(event.preventDefault).toHaveBeenCalled();
//         });

//         it('should not toggle debug mode when key pressed is not "d"', () => {
//             // Simuler un composant initialisé
//             privateComponent.isInitializedSignal.set(true);

//             const event = new KeyboardEvent('keydown', { key: 'a' });
//             spyOn(event, 'preventDefault');

//             component.onKeyDown(event);

//             expect(debugModeServiceSpy.toggleDebugMode).not.toHaveBeenCalled();
//             expect(event.preventDefault).not.toHaveBeenCalled();
//         });

//         it('should not toggle debug mode when "d" key pressed but component is not initialized', () => {
//             // Simuler un composant non initialisé
//             privateComponent.isInitializedSignal.set(false);

//             const event = new KeyboardEvent('keydown', { key: 'd' });
//             spyOn(event, 'preventDefault');

//             component.onKeyDown(event);

//             expect(debugModeServiceSpy.toggleDebugMode).not.toHaveBeenCalled();
//             expect(event.preventDefault).not.toHaveBeenCalled();
//         });
//     });
// });
