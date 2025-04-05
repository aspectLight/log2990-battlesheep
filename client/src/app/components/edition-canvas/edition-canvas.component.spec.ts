// /* eslint-disable @typescript-eslint/no-explicit-any */
// import { ComponentFixture, TestBed } from '@angular/core/testing';
// import { Position } from '@app/interfaces/game.interface';
// import { CanvasControllerService } from '@app/services/canvas-controller/canvas-controller.service';
// import { EditionCanvasRendererService } from '@app/services/edition-canvas-renderer/edition-canvas-renderer.service';
// import { EditionCanvasComponent } from './edition-canvas.component';

// describe('EditionCanvasComponent', () => {
//     let component: EditionCanvasComponent;
//     let fixture: ComponentFixture<EditionCanvasComponent>;
//     let canvasControllerServiceSpy: jasmine.SpyObj<CanvasControllerService>;
//     let canvasRendererServiceSpy: jasmine.SpyObj<EditionCanvasRendererService>;
//     let canvasElement: HTMLCanvasElement;

//     const mockPosition: Position = { row: 1, col: 1 };
//     const TEST_COORDINATE = 100;

//     const createMouseEvent = (type: string): MouseEvent => {
//         const preventDefaultSpy = jasmine.createSpy('preventDefault');
//         const event = {
//             type,
//             clientX: TEST_COORDINATE,
//             clientY: TEST_COORDINATE,
//             target: canvasElement,
//             preventDefault: preventDefaultSpy,
//             button: 0,
//         } as unknown as MouseEvent;

//         return event;
//     };

//     const createDragEvent = (type: string): DragEvent => {
//         const preventDefaultSpy = jasmine.createSpy('preventDefault');
//         const event = {
//             type,
//             clientX: TEST_COORDINATE,
//             clientY: TEST_COORDINATE,
//             target: canvasElement,
//             preventDefault: preventDefaultSpy,
//             dataTransfer: {
//                 getData: jasmine.createSpy('getData').and.returnValue('item-type'),
//             },
//         } as unknown as DragEvent;

//         return event;
//     };

//     beforeEach(async () => {
//         canvasControllerServiceSpy = jasmine.createSpyObj('CanvasControllerService', ['onMouseDown', 'onMouseMove', 'onMouseUp', 'onDrop']);
//         canvasRendererServiceSpy = jasmine.createSpyObj('EditionCanvasRendererService', ['initializeCanvasLayers', 'getGridIndex'], {
//             isReady: jasmine.createSpy('isReady').and.returnValue(true),
//         });
//         canvasRendererServiceSpy.getGridIndex.and.returnValue(mockPosition);

//         await TestBed.configureTestingModule({
//             imports: [EditionCanvasComponent],
//             providers: [
//                 { provide: CanvasControllerService, useValue: canvasControllerServiceSpy },
//                 { provide: EditionCanvasRendererService, useValue: canvasRendererServiceSpy },
//             ],
//         }).compileComponents();

//         fixture = TestBed.createComponent(EditionCanvasComponent);
//         component = fixture.componentInstance;

//         // Create a canvas element
//         canvasElement = document.createElement('canvas');
//         canvasElement.id = 'canvas';
//         fixture.nativeElement.appendChild(canvasElement);

//         fixture.detectChanges();
//     });

//     it('should create', () => {
//         expect(component).toBeTruthy();
//     });

//     describe('Computed Properties', () => {
//         it('should return correct isInitialized value', () => {
//             // Initially false
//             (component as any).isInitializedSignal.set(false);
//             fixture.detectChanges();
//             expect(component.isInitialized()).toBeFalse();

//             // Set isInitializedSignal to true directly
//             (component as any).isInitializedSignal.set(true);
//             fixture.detectChanges();

//             // Should be true after setting signal
//             expect(component.isInitialized()).toBeTrue();

//             // Reset for other tests
//             (component as any).isInitializedSignal.set(false);
//             fixture.detectChanges();
//         });
//     });

//     describe('Private Methods', () => {
//         it('should test hasCanvasReferences', () => {
//             // Create a new component instance to avoid shared state
//             const newFixture = TestBed.createComponent(EditionCanvasComponent);
//             const newComponent = newFixture.componentInstance;

//             // Initially undefined
//             expect((newComponent as any).hasCanvasReferences()).toBeFalse();

//             // Set one reference
//             (newComponent as any).tilesCanvasRef = { nativeElement: canvasElement };
//             expect((newComponent as any).hasCanvasReferences()).toBeFalse();

//             // Set all references
//             (newComponent as any).itemsCanvasRef = { nativeElement: canvasElement };
//             (newComponent as any).interactionCanvasRef = { nativeElement: canvasElement };
//             expect((newComponent as any).hasCanvasReferences()).toBeTrue();
//         });

//         it('should test getGridPosition', () => {
//             const event = { clientX: TEST_COORDINATE, clientY: TEST_COORDINATE } as MouseEvent;
//             const position = (component as any).getGridPosition(event);
//             expect(position).toEqual(mockPosition);
//             expect(canvasRendererServiceSpy.getGridIndex).toHaveBeenCalledWith(TEST_COORDINATE, TEST_COORDINATE);
//         });

//         it('should test canHandleEvent', () => {
//             // Mock isMouseOverCanvas to return true
//             spyOn<any>(component, 'isMouseOverCanvas').and.returnValue(true);

//             // When renderer is ready and mouse is over canvas
//             (canvasRendererServiceSpy.isReady as jasmine.Spy).and.returnValue(true);
//             expect((component as any).canHandleEvent({} as MouseEvent)).toBeTrue();

//             // When renderer is not ready
//             (canvasRendererServiceSpy.isReady as jasmine.Spy).and.returnValue(false);
//             expect((component as any).canHandleEvent({} as MouseEvent)).toBeFalse();

//             // When mouse is not over canvas
//             (canvasRendererServiceSpy.isReady as jasmine.Spy).and.returnValue(true);
//             (component as any).isMouseOverCanvas.and.returnValue(false);
//             expect((component as any).canHandleEvent({} as MouseEvent)).toBeFalse();
//         });
//     });

//     describe('Canvas Initialization', () => {
//         beforeEach(() => {
//             // Reset the spy calls
//             canvasRendererServiceSpy.initializeCanvasLayers.calls.reset();
//         });

//         it('should initialize canvas after view init', () => {
//             // Set the canvas references directly
//             (component as any).tilesCanvasRef = { nativeElement: canvasElement };
//             (component as any).itemsCanvasRef = { nativeElement: canvasElement };
//             (component as any).interactionCanvasRef = { nativeElement: canvasElement };

//             component.ngAfterViewInit();
//             expect(canvasRendererServiceSpy.initializeCanvasLayers).toHaveBeenCalledWith({
//                 tilesCanvas: canvasElement,
//                 itemsCanvas: canvasElement,
//                 interactionCanvas: canvasElement,
//             });
//             expect((component as any).isInitializedSignal()).toBeTrue();
//         });

//         it('should not initialize when canvas references are missing', () => {
//             // Create a new component instance to avoid shared state
//             const newFixture = TestBed.createComponent(EditionCanvasComponent);
//             const newComponent = newFixture.componentInstance;

//             // Don't set any canvas references
//             newComponent.ngAfterViewInit();
//             expect(canvasRendererServiceSpy.initializeCanvasLayers).not.toHaveBeenCalled();
//             expect((newComponent as any).isInitializedSignal()).toBeFalse();
//         });
//     });

//     describe('Mouse Events', () => {
//         beforeEach(() => {
//             // Mock the isMouseOverCanvas method to always return true for our tests
//             spyOn<any>(component, 'isMouseOverCanvas').and.callFake((event: MouseEvent) => {
//                 return event.target === canvasElement;
//             });
//         });

//         describe('Mouse Down', () => {
//             it('should handle mouse down on canvas', async () => {
//                 const event = createMouseEvent('mousedown');

//                 await component.onMouseDown(event);

//                 expect(canvasRendererServiceSpy.getGridIndex).toHaveBeenCalledWith(TEST_COORDINATE, TEST_COORDINATE);
//                 expect(canvasControllerServiceSpy.onMouseDown).toHaveBeenCalledWith(event, mockPosition);
//                 expect(event.preventDefault).toHaveBeenCalled();
//             });

//             it('should not handle mouse down when not on canvas', async () => {
//                 const event = createMouseEvent('mousedown');
//                 (component as any).isMouseOverCanvas.and.returnValue(false);

//                 await component.onMouseDown(event);

//                 expect(canvasRendererServiceSpy.getGridIndex).not.toHaveBeenCalled();
//                 expect(canvasControllerServiceSpy.onMouseDown).not.toHaveBeenCalled();
//                 expect(event.preventDefault).not.toHaveBeenCalled();
//             });
//         });

//         describe('Mouse Move', () => {
//             it('should handle mouse move on canvas', async () => {
//                 const event = createMouseEvent('mousemove');

//                 await component.onMouseMove(event);

//                 expect(canvasRendererServiceSpy.getGridIndex).toHaveBeenCalledWith(TEST_COORDINATE, TEST_COORDINATE);
//                 expect(canvasControllerServiceSpy.onMouseMove).toHaveBeenCalledWith(event, mockPosition);
//                 expect(event.preventDefault).toHaveBeenCalled();
//             });

//             it('should not handle mouse move when not on canvas', async () => {
//                 const event = createMouseEvent('mousemove');
//                 (component as any).isMouseOverCanvas.and.returnValue(false);

//                 await component.onMouseMove(event);

//                 expect(canvasRendererServiceSpy.getGridIndex).not.toHaveBeenCalled();
//                 expect(canvasControllerServiceSpy.onMouseMove).not.toHaveBeenCalled();
//                 expect(event.preventDefault).not.toHaveBeenCalled();
//             });
//         });

//         describe('Mouse Up', () => {
//             it('should handle mouse up on canvas', () => {
//                 const event = createMouseEvent('mouseup');

//                 component.onMouseUp(event);

//                 expect(canvasControllerServiceSpy.onMouseUp).toHaveBeenCalled();
//                 expect(event.preventDefault).toHaveBeenCalled();
//             });

//             it('should not handle mouse up when not on canvas', () => {
//                 const event = createMouseEvent('mouseup');
//                 (component as any).isMouseOverCanvas.and.returnValue(false);

//                 component.onMouseUp(event);

//                 expect(canvasControllerServiceSpy.onMouseUp).not.toHaveBeenCalled();
//                 expect(event.preventDefault).not.toHaveBeenCalled();
//             });
//         });

//         it('should prevent context menu', () => {
//             const event = createMouseEvent('contextmenu');
//             component.onContextMenu(event);
//             expect(event.preventDefault).toHaveBeenCalled();
//         });
//     });

//     describe('Drag and Drop Events', () => {
//         describe('Drop Event', () => {
//             it('should handle drop event', async () => {
//                 const event = createDragEvent('drop');

//                 await component.onDrop(event);

//                 expect(canvasRendererServiceSpy.getGridIndex).toHaveBeenCalledWith(TEST_COORDINATE, TEST_COORDINATE);
//                 expect(canvasControllerServiceSpy.onDrop).toHaveBeenCalledWith(event, mockPosition);
//                 expect(event.preventDefault).toHaveBeenCalled();
//             });

//             it('should not handle drop when renderer is not ready', async () => {
//                 const event = createDragEvent('drop');
//                 (canvasRendererServiceSpy.isReady as jasmine.Spy).and.returnValue(false);

//                 await component.onDrop(event);

//                 expect(canvasRendererServiceSpy.getGridIndex).not.toHaveBeenCalled();
//                 expect(canvasControllerServiceSpy.onDrop).not.toHaveBeenCalled();
//             });
//         });

//         describe('Drag Over Event', () => {
//             it('should prevent default on drag over', () => {
//                 const event = createDragEvent('dragover');
//                 component.onDragOver(event);
//                 expect(event.preventDefault).toHaveBeenCalled();
//             });
//         });
//     });

//     describe('isMouseOverCanvas', () => {
//         let tilesCanvas: HTMLCanvasElement;
//         let itemsCanvas: HTMLCanvasElement;
//         let interactionCanvas: HTMLCanvasElement;
//         let containerElement: HTMLElement;
//         let otherCanvas: HTMLCanvasElement;
//         let nonCanvasElement: HTMLElement;

//         beforeEach(() => {
//             // Create canvas elements
//             tilesCanvas = document.createElement('canvas');
//             itemsCanvas = document.createElement('canvas');
//             interactionCanvas = document.createElement('canvas');

//             // Create container and other elements
//             containerElement = document.createElement('div');
//             otherCanvas = document.createElement('canvas');
//             nonCanvasElement = document.createElement('div');

//             // Set up container hierarchy
//             containerElement.appendChild(tilesCanvas);
//             containerElement.appendChild(itemsCanvas);
//             containerElement.appendChild(interactionCanvas);
//             containerElement.appendChild(otherCanvas);

//             // Set component canvas references
//             (component as any).tilesCanvasRef = { nativeElement: tilesCanvas };
//             (component as any).itemsCanvasRef = { nativeElement: itemsCanvas };
//             (component as any).interactionCanvasRef = { nativeElement: interactionCanvas };

//             // Set parent element for tilesCanvas
//             Object.defineProperty(tilesCanvas, 'parentElement', { value: containerElement });
//         });

//         it('should return true when target is tilesCanvas', () => {
//             const event = { target: tilesCanvas } as unknown as MouseEvent;
//             const result = (component as any).isMouseOverCanvas(event);
//             expect(result).toBeTrue();
//         });

//         it('should return true when target is itemsCanvas', () => {
//             const event = { target: itemsCanvas } as unknown as MouseEvent;
//             const result = (component as any).isMouseOverCanvas(event);
//             expect(result).toBeTrue();
//         });

//         it('should return true when target is interactionCanvas', () => {
//             const event = { target: interactionCanvas } as unknown as MouseEvent;
//             const result = (component as any).isMouseOverCanvas(event);
//             expect(result).toBeTrue();
//         });

//         it('should return true when target is another canvas in the container', () => {
//             const event = { target: otherCanvas } as unknown as MouseEvent;
//             const result = (component as any).isMouseOverCanvas(event);
//             expect(result).toBeTrue();
//         });

//         it('should return false when target is not a canvas', () => {
//             const event = { target: nonCanvasElement } as unknown as MouseEvent;
//             const result = (component as any).isMouseOverCanvas(event);
//             expect(result).toBeFalse();
//         });

//         it('should return false when canvas references are undefined', () => {
//             // Remove canvas references
//             (component as any).tilesCanvasRef = undefined;
//             (component as any).itemsCanvasRef = undefined;
//             (component as any).interactionCanvasRef = undefined;

//             const event = { target: otherCanvas } as unknown as MouseEvent;
//             const result = (component as any).isMouseOverCanvas(event);
//             expect(result).toBeFalse();
//         });

//         it('should handle null parent element', () => {
//             const mockElement = document.createElement('div');
//             const mockEvent = { target: mockElement } as unknown as MouseEvent;

//             // Mock the parentElement property
//             Object.defineProperty(mockElement, 'parentElement', { get: () => null });

//             // Should return false when parent is null
//             expect((component as any).isMouseOverCanvas(mockEvent)).toBeFalse();
//         });
//     });
// });
