/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable max-lines */
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { CANVAS_DIMENSION_PX, TOOLTIP_DELAY } from '@app/constants/canvas-core.constants';
import { ITEM_LABELS } from '@app/constants/game-board-editor.constants';
import { Position } from '@app/interfaces/core/coordinate.interface';
import { CanvasItem } from '@app/interfaces/game/item.interface';
import { BoardStateService } from '@app/services/board-state/board-state.service';
import { CanvasControllerService } from '@app/services/canvas-controller/canvas-controller.service';
import { EditionCanvasRendererService } from '@app/services/edition-canvas-renderer/edition-canvas-renderer.service';
import { ItemType } from '@common/enums/item.enum';
import { EditionCanvasComponent } from './edition-canvas.component';

fdescribe('EditionCanvasComponent', () => {
    let component: EditionCanvasComponent;
    let fixture: ComponentFixture<EditionCanvasComponent>;
    let canvasControllerServiceSpy: jasmine.SpyObj<CanvasControllerService>;
    let canvasRendererServiceSpy: jasmine.SpyObj<EditionCanvasRendererService>;
    let boardStateServiceSpy: jasmine.SpyObj<BoardStateService>;
    let canvasElement: HTMLCanvasElement;
    let isMouseOverCanvasSpy: jasmine.Spy;

    const mockPosition: Position = { row: 1, col: 1 };
    const TEST_COORDINATE = 100;
    const mockItem: CanvasItem = {
        id: 'test-item-id',
        type: ItemType.Potion,
        position: mockPosition,
    };
    const TOOLTIP_OFFSET_X = 10;
    const TOOLTIP_OFFSET_Y = 10;
    const TEST_TIMEOUT = 1000;

    const createMouseEvent = (type: string): MouseEvent => {
        const preventDefaultSpy = jasmine.createSpy('preventDefault');
        const event = {
            type,
            clientX: TEST_COORDINATE,
            clientY: TEST_COORDINATE,
            target: canvasElement,
            preventDefault: preventDefaultSpy,
            button: 0,
        } as unknown as MouseEvent;

        return event;
    };

    const createDragEvent = (type: string): DragEvent => {
        const preventDefaultSpy = jasmine.createSpy('preventDefault');
        const event = {
            type,
            clientX: TEST_COORDINATE,
            clientY: TEST_COORDINATE,
            target: canvasElement,
            preventDefault: preventDefaultSpy,
            dataTransfer: {
                getData: jasmine.createSpy('getData').and.returnValue('item-type'),
            },
        } as unknown as DragEvent;

        return event;
    };

    beforeEach(async () => {
        canvasControllerServiceSpy = jasmine.createSpyObj('CanvasControllerService', ['onMouseDown', 'onMouseMove', 'onMouseUp', 'onDrop']);
        canvasRendererServiceSpy = jasmine.createSpyObj('EditionCanvasRendererService', ['initializeCanvasLayers', 'getGridIndex', 'isReady']);
        boardStateServiceSpy = jasmine.createSpyObj('BoardStateService', ['findItemAtPosition']);
        canvasRendererServiceSpy.getGridIndex.and.returnValue(mockPosition);
        // Default to not ready
        canvasRendererServiceSpy.isReady.and.returnValue(false);

        await TestBed.configureTestingModule({
            imports: [EditionCanvasComponent],
            providers: [
                { provide: CanvasControllerService, useValue: canvasControllerServiceSpy },
                { provide: EditionCanvasRendererService, useValue: canvasRendererServiceSpy },
                { provide: BoardStateService, useValue: boardStateServiceSpy },
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(EditionCanvasComponent);
        component = fixture.componentInstance;

        // Create a canvas element
        canvasElement = document.createElement('canvas');
        canvasElement.id = 'canvas';
        fixture.nativeElement.appendChild(canvasElement);

        // Set up canvas references
        (component as any).tilesCanvasRef = { nativeElement: canvasElement };
        (component as any).itemsCanvasRef = { nativeElement: canvasElement };
        (component as any).interactionCanvasRef = { nativeElement: canvasElement };

        // Mock getBoundingClientRect
        spyOn(canvasElement, 'getBoundingClientRect').and.returnValue({
            left: 0,
            top: 0,
            right: 0,
            bottom: 0,
            width: 0,
            height: 0,
            x: 0,
            y: 0,
            toJSON: () => ({}),
        });

        // Create a spy on isMouseOverCanvas that can be changed by individual tests
        isMouseOverCanvasSpy = spyOn<any>(component, 'isMouseOverCanvas');
        // Default to returning true
        isMouseOverCanvasSpy.and.returnValue(true);

        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    describe('Computed Properties', () => {
        it('should return false when renderer is ready', () => {
            TestBed.resetTestingModule();

            // Create new spies for this test
            const readySpy = jasmine.createSpyObj('EditionCanvasRendererService', ['initializeCanvasLayers', 'getGridIndex', 'isReady']);
            readySpy.isReady.and.returnValue(true);

            TestBed.configureTestingModule({
                imports: [EditionCanvasComponent],
                providers: [
                    {
                        provide: CanvasControllerService,
                        useValue: jasmine.createSpyObj('CanvasControllerService', ['onMouseDown', 'onMouseMove', 'onMouseUp', 'onDrop']),
                    },
                    { provide: EditionCanvasRendererService, useValue: readySpy },
                    { provide: BoardStateService, useValue: jasmine.createSpyObj('BoardStateService', ['findItemAtPosition']) },
                ],
            });

            const testFixture = TestBed.createComponent(EditionCanvasComponent);
            const testComponent = testFixture.componentInstance;
            testFixture.detectChanges();

            expect(testComponent.isLoading()).toBeFalse();
        });

        it('should return true when renderer is not ready', () => {
            TestBed.resetTestingModule();

            // Create new spies for this test
            const notReadySpy = jasmine.createSpyObj('EditionCanvasRendererService', ['initializeCanvasLayers', 'getGridIndex', 'isReady']);
            notReadySpy.isReady.and.returnValue(false);

            TestBed.configureTestingModule({
                imports: [EditionCanvasComponent],
                providers: [
                    {
                        provide: CanvasControllerService,
                        useValue: jasmine.createSpyObj('CanvasControllerService', ['onMouseDown', 'onMouseMove', 'onMouseUp', 'onDrop']),
                    },
                    { provide: EditionCanvasRendererService, useValue: notReadySpy },
                    { provide: BoardStateService, useValue: jasmine.createSpyObj('BoardStateService', ['findItemAtPosition']) },
                ],
            });

            const testFixture = TestBed.createComponent(EditionCanvasComponent);
            const testComponent = testFixture.componentInstance;
            testFixture.detectChanges();

            expect(testComponent.isLoading()).toBeTrue();
        });
    });

    describe('Private Methods', () => {
        it('should test hasCanvasReferences', () => {
            // Create a new component instance to avoid shared state
            const newFixture = TestBed.createComponent(EditionCanvasComponent);
            const newComponent = newFixture.componentInstance;

            // Initially undefined
            expect((newComponent as any).hasCanvasReferences()).toBeFalse();

            // Set one reference
            (newComponent as any).tilesCanvasRef = { nativeElement: canvasElement };
            expect((newComponent as any).hasCanvasReferences()).toBeFalse();

            // Set all references
            (newComponent as any).itemsCanvasRef = { nativeElement: canvasElement };
            (newComponent as any).interactionCanvasRef = { nativeElement: canvasElement };
            expect((newComponent as any).hasCanvasReferences()).toBeTrue();
        });

        it('should test getGridPosition', () => {
            const event = { clientX: TEST_COORDINATE, clientY: TEST_COORDINATE } as MouseEvent;
            const position = (component as any).getGridPosition(event);
            expect(position).toEqual(mockPosition);
            expect(canvasRendererServiceSpy.getGridIndex).toHaveBeenCalledWith(TEST_COORDINATE, TEST_COORDINATE);
        });

        it('should test canHandleEvent', () => {
            // Make sure to use the existing spy instead of creating a new one
            isMouseOverCanvasSpy.and.returnValue(true);

            // When renderer is ready and mouse is over canvas
            canvasRendererServiceSpy.isReady.and.returnValue(true);
            expect((component as any).canHandleEvent({} as MouseEvent)).toBeTrue();

            // When renderer is not ready
            canvasRendererServiceSpy.isReady.and.returnValue(false);
            expect((component as any).canHandleEvent({} as MouseEvent)).toBeFalse();

            // When mouse is not over canvas
            canvasRendererServiceSpy.isReady.and.returnValue(true);
            isMouseOverCanvasSpy.and.returnValue(false);
            expect((component as any).canHandleEvent({} as MouseEvent)).toBeFalse();
        });

        it('should test calculateTooltipPosition', () => {
            const event = { clientX: TEST_COORDINATE, clientY: TEST_COORDINATE } as MouseEvent;
            const mockRect = new DOMRect(0, 0, 0, 0);
            spyOn(component['interactionCanvasRef'].nativeElement, 'getBoundingClientRect').and.returnValue(mockRect);
            const position = (component as any).calculateTooltipPosition(event);
            expect(position).toEqual({ x: TEST_COORDINATE + TOOLTIP_OFFSET_X, y: TEST_COORDINATE - TOOLTIP_OFFSET_Y });
        });

        it('should test scheduleTooltipDisplay', fakeAsync(() => {
            const position = { x: TEST_COORDINATE, y: TEST_COORDINATE };
            (component as any).scheduleTooltipDisplay(ItemType.Potion, position);

            // Tooltip should not be visible immediately
            expect(component.tooltip().visible).toBeFalse();

            // After delay, tooltip should be visible with correct text
            tick(TOOLTIP_DELAY);
            expect(component.tooltip().visible).toBeTrue();
            expect(component.tooltip().text).toBe(ITEM_LABELS[ItemType.Potion]);
            expect(component.tooltip().x).toBe(TEST_COORDINATE);
            expect(component.tooltip().y).toBe(TEST_COORDINATE);
        }));

        it('should fallback to itemType when ITEM_LABELS does not have the type', fakeAsync(() => {
            const position = { x: TEST_COORDINATE, y: TEST_COORDINATE };
            // Use a value that doesn't exist in ITEM_LABELS
            const invalidItemType = 'NonExistentItemType' as unknown as ItemType;

            // Call the method with the invalid item type
            (component as any).scheduleTooltipDisplay(invalidItemType, position);

            // After delay, tooltip should show the raw item type as fallback
            tick(TOOLTIP_DELAY);
            expect(component.tooltip().visible).toBeTrue();
            expect(component.tooltip().text).toBe(invalidItemType);
            expect(component.tooltip().x).toBe(TEST_COORDINATE);
            expect(component.tooltip().y).toBe(TEST_COORDINATE);
        }));

        it('should test clearTooltipTimeout', () => {
            // Set up a timeout
            const timeoutId = window.setTimeout(() => {
                // Empty function for testing
            }, TEST_TIMEOUT);
            (component as any).tooltipTimeoutId = timeoutId;

            // Spy on clearTimeout
            spyOn(window, 'clearTimeout');

            // Clear the timeout
            (component as any).clearTooltipTimeout();

            // Verify clearTimeout was called with the correct ID
            expect(window.clearTimeout).toHaveBeenCalledWith(timeoutId);
            expect((component as any).tooltipTimeoutId).toBeNull();
        });

        it('should test hideTooltip', () => {
            // Set up initial tooltip state
            component.tooltip.set({ visible: true, text: 'Test', x: 0, y: 0 });

            // Hide the tooltip
            (component as any).hideTooltip();

            // Verify tooltip is hidden
            expect(component.tooltip().visible).toBeFalse();
            expect(component.tooltip().text).toBe('Test');
        });

        it('should test handleItemHover with item', () => {
            // Set up board state to return an item
            boardStateServiceSpy.findItemAtPosition.and.returnValue(mockItem);

            // Spy on methods
            spyOn<any>(component, 'clearTooltipTimeout');
            spyOn<any>(component, 'calculateTooltipPosition').and.returnValue({ x: TEST_COORDINATE, y: TEST_COORDINATE });
            spyOn<any>(component, 'scheduleTooltipDisplay');

            // Call handleItemHover
            const event = { clientX: TEST_COORDINATE, clientY: TEST_COORDINATE } as MouseEvent;
            (component as any).handleItemHover(event, mockPosition);

            // Verify methods were called
            expect((component as any).clearTooltipTimeout).toHaveBeenCalled();
            expect((component as any).calculateTooltipPosition).toHaveBeenCalledWith(event);
            expect((component as any).scheduleTooltipDisplay).toHaveBeenCalledWith(ItemType.Potion, { x: TEST_COORDINATE, y: TEST_COORDINATE });
        });

        it('should test handleItemHover without item', () => {
            // Set up board state to return no item
            boardStateServiceSpy.findItemAtPosition.and.returnValue(undefined);

            // Spy on methods
            spyOn<any>(component, 'clearTooltipTimeout');
            spyOn<any>(component, 'hideTooltip');

            // Call handleItemHover
            const event = { clientX: TEST_COORDINATE, clientY: TEST_COORDINATE } as MouseEvent;
            (component as any).handleItemHover(event, mockPosition);

            // Verify methods were called
            expect((component as any).clearTooltipTimeout).toHaveBeenCalled();
            expect((component as any).hideTooltip).toHaveBeenCalled();
        });
    });

    describe('Canvas Initialization', () => {
        beforeEach(() => {
            // Reset the spy calls
            canvasRendererServiceSpy.initializeCanvasLayers.calls.reset();
        });

        it('should initialize canvas after view init', () => {
            // Set the canvas references directly
            (component as any).tilesCanvasRef = { nativeElement: canvasElement };
            (component as any).itemsCanvasRef = { nativeElement: canvasElement };
            (component as any).interactionCanvasRef = { nativeElement: canvasElement };

            component.ngAfterViewInit();
            expect(canvasRendererServiceSpy.initializeCanvasLayers).toHaveBeenCalledWith({
                tilesCanvas: canvasElement,
                itemsCanvas: canvasElement,
                interactionCanvas: canvasElement,
            });
            expect((component as any).isInitializedSignal()).toBeTrue();
        });

        it('should not initialize when canvas references are missing', () => {
            // Create a new component instance to avoid shared state
            const newFixture = TestBed.createComponent(EditionCanvasComponent);
            const newComponent = newFixture.componentInstance;

            // Don't set any canvas references
            newComponent.ngAfterViewInit();
            expect(canvasRendererServiceSpy.initializeCanvasLayers).not.toHaveBeenCalled();
            expect((newComponent as any).isInitializedSignal()).toBeFalse();
        });

        it('should properly call initializeCanvasLayers with canvas dimensions', () => {
            // Instead of directly testing the exact canvas elements,
            // we'll focus on verifying the dimensions are set and the method is called

            // Create a spy on the private method
            const initSpy = spyOn<any>(component, 'initializeCanvasLayers').and.callThrough();

            // Spy on the renderer service to avoid actual call but track arguments
            canvasRendererServiceSpy.initializeCanvasLayers.calls.reset();

            // Call the lifecycle method
            component.ngAfterViewInit();

            // Verify the method was called
            expect(initSpy).toHaveBeenCalled();

            // Check that the renderer service's initialize method was called
            expect(canvasRendererServiceSpy.initializeCanvasLayers).toHaveBeenCalled();

            // Verify the canvas dimensions are correctly set on the actual elements used
            if (canvasRendererServiceSpy.initializeCanvasLayers.calls.count() > 0) {
                const args = canvasRendererServiceSpy.initializeCanvasLayers.calls.mostRecent().args[0];
                if (args) {
                    // Check dimensions of the actual canvases used
                    if (args.tilesCanvas) {
                        expect(args.tilesCanvas.width).toBe(CANVAS_DIMENSION_PX);
                        expect(args.tilesCanvas.height).toBe(CANVAS_DIMENSION_PX);
                    }
                    if (args.itemsCanvas) {
                        expect(args.itemsCanvas.width).toBe(CANVAS_DIMENSION_PX);
                        expect(args.itemsCanvas.height).toBe(CANVAS_DIMENSION_PX);
                    }
                    if (args.interactionCanvas) {
                        expect(args.interactionCanvas.width).toBe(CANVAS_DIMENSION_PX);
                        expect(args.interactionCanvas.height).toBe(CANVAS_DIMENSION_PX);
                    }
                }
            }
        });

        it('should return early from initializeCanvasLayers when hasCanvasReferences returns false', () => {
            // Create a fresh component instance to avoid state from previous tests
            const newFixture = TestBed.createComponent(EditionCanvasComponent);
            const newComponent = newFixture.componentInstance;

            // Create a spy on hasCanvasReferences that returns false
            const hasCanvasReferencesSpy = spyOn<any>(newComponent, 'hasCanvasReferences').and.returnValue(false);

            // Get the renderer spy for this component
            const newRendererSpy = TestBed.inject(EditionCanvasRendererService) as jasmine.SpyObj<EditionCanvasRendererService>;

            // Directly call the private method
            (newComponent as any).initializeCanvasLayers();

            // Verify that hasCanvasReferences was called
            expect(hasCanvasReferencesSpy).toHaveBeenCalled();

            // Verify that the method returned early and did not call initializeCanvasLayers
            expect(newRendererSpy.initializeCanvasLayers).not.toHaveBeenCalled();

            // Verify that isInitializedSignal was not set to true
            expect((newComponent as any).isInitializedSignal()).toBeFalse();
        });
    });

    describe('Mouse Events', () => {
        beforeEach(() => {
            // Set renderer to ready state for mouse event tests
            canvasRendererServiceSpy.isReady.and.returnValue(true);
            // Ensure isMouseOverCanvas returns true by default
            isMouseOverCanvasSpy.and.returnValue(true);
        });

        describe('Mouse Down', () => {
            it('should handle mouse down on canvas', async () => {
                const event = createMouseEvent('mousedown');

                await component.onMouseDown(event);

                expect(canvasRendererServiceSpy.getGridIndex).toHaveBeenCalledWith(TEST_COORDINATE, TEST_COORDINATE);
                expect(canvasControllerServiceSpy.onMouseDown).toHaveBeenCalledWith(event, mockPosition);
                expect(event.preventDefault).toHaveBeenCalled();
            });

            it('should not handle mouse down when not on canvas', async () => {
                const event = createMouseEvent('mousedown');
                isMouseOverCanvasSpy.and.returnValue(false);

                await component.onMouseDown(event);

                expect(canvasRendererServiceSpy.getGridIndex).not.toHaveBeenCalled();
                expect(canvasControllerServiceSpy.onMouseDown).not.toHaveBeenCalled();
                expect(event.preventDefault).not.toHaveBeenCalled();
            });
        });

        describe('Mouse Move', () => {
            it('should handle mouse move on canvas', async () => {
                const event = createMouseEvent('mousemove');

                await component.onMouseMove(event);

                expect(canvasRendererServiceSpy.getGridIndex).toHaveBeenCalledWith(TEST_COORDINATE, TEST_COORDINATE);
                expect(canvasControllerServiceSpy.onMouseMove).toHaveBeenCalledWith(event, mockPosition);
                expect(event.preventDefault).toHaveBeenCalled();
            });

            it('should not handle mouse move when not on canvas', async () => {
                const event = createMouseEvent('mousemove');
                isMouseOverCanvasSpy.and.returnValue(false);

                await component.onMouseMove(event);

                expect(canvasRendererServiceSpy.getGridIndex).not.toHaveBeenCalled();
                expect(canvasControllerServiceSpy.onMouseMove).not.toHaveBeenCalled();
                expect(event.preventDefault).not.toHaveBeenCalled();
            });
        });

        describe('Mouse Up', () => {
            it('should handle mouse up on canvas', () => {
                const event = createMouseEvent('mouseup');

                component.onMouseUp(event);

                expect(canvasControllerServiceSpy.onMouseUp).toHaveBeenCalled();
                expect(event.preventDefault).toHaveBeenCalled();
            });

            it('should not handle mouse up when not on canvas', () => {
                const event = createMouseEvent('mouseup');
                isMouseOverCanvasSpy.and.returnValue(false);

                component.onMouseUp(event);

                expect(canvasControllerServiceSpy.onMouseUp).not.toHaveBeenCalled();
                expect(event.preventDefault).not.toHaveBeenCalled();
            });
        });

        it('should prevent context menu', () => {
            const event = createMouseEvent('contextmenu');
            component.onContextMenu(event);
            expect(event.preventDefault).toHaveBeenCalled();
        });

        it('should handle mouse leave', () => {
            // Spy on methods
            spyOn<any>(component, 'clearTooltipTimeout');
            spyOn<any>(component, 'hideTooltip');

            // Call onMouseLeave
            component.onMouseLeave();

            // Verify methods were called
            expect((component as any).clearTooltipTimeout).toHaveBeenCalled();
            expect((component as any).hideTooltip).toHaveBeenCalled();
        });
    });

    describe('Drag and Drop Events', () => {
        beforeEach(() => {
            // Set renderer to ready state for drag and drop tests
            canvasRendererServiceSpy.isReady.and.returnValue(true);
        });

        describe('Drop Event', () => {
            it('should handle drop event', async () => {
                const event = createDragEvent('drop');

                await component.onDrop(event);

                expect(canvasRendererServiceSpy.getGridIndex).toHaveBeenCalledWith(TEST_COORDINATE, TEST_COORDINATE);
                expect(canvasControllerServiceSpy.onDrop).toHaveBeenCalledWith(event, mockPosition);
                expect(event.preventDefault).toHaveBeenCalled();
            });

            it('should not handle drop when renderer is not ready', async () => {
                const event = createDragEvent('drop');
                canvasRendererServiceSpy.isReady.and.returnValue(false);

                await component.onDrop(event);

                expect(canvasRendererServiceSpy.getGridIndex).not.toHaveBeenCalled();
                expect(canvasControllerServiceSpy.onDrop).not.toHaveBeenCalled();
            });
        });

        describe('Drag Over Event', () => {
            it('should prevent default on drag over', () => {
                const event = createDragEvent('dragover');
                component.onDragOver(event);
                expect(event.preventDefault).toHaveBeenCalled();
            });
        });
    });

    describe('isMouseOverCanvas', () => {
        // Restore original implementation for these tests
        beforeEach(() => {
            isMouseOverCanvasSpy.and.callThrough();
        });

        let tilesCanvas: HTMLCanvasElement;
        let itemsCanvas: HTMLCanvasElement;
        let interactionCanvas: HTMLCanvasElement;
        let containerElement: HTMLElement;
        let otherCanvas: HTMLCanvasElement;
        let nonCanvasElement: HTMLElement;

        beforeEach(() => {
            // Create canvas elements
            tilesCanvas = document.createElement('canvas');
            itemsCanvas = document.createElement('canvas');
            interactionCanvas = document.createElement('canvas');

            // Create container and other elements
            containerElement = document.createElement('div');
            otherCanvas = document.createElement('canvas');
            nonCanvasElement = document.createElement('div');

            // Set up container hierarchy
            containerElement.appendChild(tilesCanvas);
            containerElement.appendChild(itemsCanvas);
            containerElement.appendChild(interactionCanvas);
            containerElement.appendChild(otherCanvas);

            // Set component canvas references
            (component as any).tilesCanvasRef = { nativeElement: tilesCanvas };
            (component as any).itemsCanvasRef = { nativeElement: itemsCanvas };
            (component as any).interactionCanvasRef = { nativeElement: interactionCanvas };

            // Set parent element for tilesCanvas
            Object.defineProperty(tilesCanvas, 'parentElement', { value: containerElement });
            Object.defineProperty(itemsCanvas, 'parentElement', { value: containerElement });
            Object.defineProperty(interactionCanvas, 'parentElement', { value: containerElement });
            Object.defineProperty(otherCanvas, 'parentElement', { value: containerElement });
            Object.defineProperty(nonCanvasElement, 'parentElement', { value: containerElement });
        });

        it('should return true when target is tilesCanvas', () => {
            const event = { target: tilesCanvas } as unknown as MouseEvent;
            const result = (component as any).isMouseOverCanvas(event);
            expect(result).toBeTrue();
        });

        it('should return true when target is itemsCanvas', () => {
            const event = { target: itemsCanvas } as unknown as MouseEvent;
            const result = (component as any).isMouseOverCanvas(event);
            expect(result).toBeTrue();
        });

        it('should return true when target is interactionCanvas', () => {
            const event = { target: interactionCanvas } as unknown as MouseEvent;
            const result = (component as any).isMouseOverCanvas(event);
            expect(result).toBeTrue();
        });

        it('should return true when target is another canvas in the container', () => {
            const event = { target: otherCanvas } as unknown as MouseEvent;
            const result = (component as any).isMouseOverCanvas(event);
            expect(result).toBeTrue();
        });

        it('should return false when target is not a canvas', () => {
            const event = { target: nonCanvasElement } as unknown as MouseEvent;
            const result = (component as any).isMouseOverCanvas(event);
            expect(result).toBeFalse();
        });

        it('should return false when canvas references are undefined', () => {
            // Create a fresh component to avoid affecting other tests
            const testFixture = TestBed.createComponent(EditionCanvasComponent);
            const testComponent = testFixture.componentInstance;

            // Remove canvas references
            (testComponent as any).tilesCanvasRef = undefined;
            (testComponent as any).itemsCanvasRef = undefined;
            (testComponent as any).interactionCanvasRef = undefined;

            const event = { target: otherCanvas } as unknown as MouseEvent;
            const result = (testComponent as any).isMouseOverCanvas(event);
            expect(result).toBeFalse();
        });

        it('should handle null parent element', () => {
            const mockElement = document.createElement('div');
            const mockEvent = { target: mockElement } as unknown as MouseEvent;

            // Mock the parentElement property
            Object.defineProperty(mockElement, 'parentElement', { get: () => null });

            // Should return false when parent is null
            expect((component as any).isMouseOverCanvas(mockEvent)).toBeFalse();
        });
    });

    describe('Lifecycle Hooks', () => {
        it('should clear tooltip timeout on destroy', () => {
            // Set up a timeout
            const timeoutId = window.setTimeout(() => {
                // Empty function for testing
            }, TEST_TIMEOUT);
            (component as any).tooltipTimeoutId = timeoutId;

            // Spy on clearTimeout
            spyOn(window, 'clearTimeout');

            // Call ngOnDestroy
            component.ngOnDestroy();

            // Verify clearTimeout was called with the correct ID
            expect(window.clearTimeout).toHaveBeenCalledWith(timeoutId);
            expect((component as any).tooltipTimeoutId).toBeNull();
        });
    });

    describe('isLoading', () => {
        it('should be true when renderer is not ready', () => {
            // We need a fresh component to test isLoading properly
            const newFixture = TestBed.createComponent(EditionCanvasComponent);
            const newComponent = newFixture.componentInstance;

            // Get the injected spy
            const newRendererSpy = TestBed.inject(EditionCanvasRendererService) as jasmine.SpyObj<EditionCanvasRendererService>;

            // Set to not ready
            newRendererSpy.isReady.and.returnValue(false);
            newFixture.detectChanges();
            expect(newComponent.isLoading()).toBe(true);
        });

        it('should be false when renderer is ready', () => {
            // We need a fresh component to test isLoading properly
            const newFixture = TestBed.createComponent(EditionCanvasComponent);
            const newComponent = newFixture.componentInstance;

            // Get the injected spy
            const newRendererSpy = TestBed.inject(EditionCanvasRendererService) as jasmine.SpyObj<EditionCanvasRendererService>;

            // Set to ready
            newRendererSpy.isReady.and.returnValue(true);
            newFixture.detectChanges();
            expect(newComponent.isLoading()).toBe(false);
        });
    });

    describe('onDrop', () => {
        it('should not handle drop when renderer is not ready', async () => {
            canvasRendererServiceSpy.isReady.and.returnValue(false);
            const dragEvent = createDragEvent('drop');
            await component.onDrop(dragEvent);
            expect(canvasControllerServiceSpy.onDrop).not.toHaveBeenCalled();
        });

        it('should handle drop when renderer is ready', async () => {
            canvasRendererServiceSpy.isReady.and.returnValue(true);
            const dragEvent = createDragEvent('drop');
            await component.onDrop(dragEvent);
            expect(canvasControllerServiceSpy.onDrop).toHaveBeenCalled();
        });
    });

    describe('canHandleEvent', () => {
        it('should return false when renderer is not ready', () => {
            canvasRendererServiceSpy.isReady.and.returnValue(false);
            isMouseOverCanvasSpy.and.returnValue(true);
            expect((component as any).canHandleEvent(new MouseEvent('mousedown'))).toBe(false);
        });

        it('should return true when renderer is ready', () => {
            canvasRendererServiceSpy.isReady.and.returnValue(true);
            isMouseOverCanvasSpy.and.returnValue(true);
            expect((component as any).canHandleEvent(new MouseEvent('mousedown'))).toBe(true);
        });
    });
});
