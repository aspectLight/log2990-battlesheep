/* eslint-disable @typescript-eslint/no-explicit-any */
/* import { provideZoneChangeDetection } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';
import { TOOLTIP_DELAY } from '@app/constants/canvas-core.constants';
import { Position } from '@app/interfaces/game.interface';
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

    const mockPosition: Position = { row: 1, col: 1 };
    const TEST_COORDINATE = 100;
    const TEST_TIMEOUT_ID = 123; // Define a constant for the test timeout ID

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
        canvasRendererServiceSpy = jasmine.createSpyObj('EditionCanvasRendererService', ['initializeCanvasLayers', 'getGridIndex'], {
            isReady: jasmine.createSpy('isReady').and.returnValue(true),
        });
        boardStateServiceSpy = jasmine.createSpyObj('BoardStateService', ['findItemAtPosition']);
        canvasRendererServiceSpy.getGridIndex.and.returnValue(mockPosition);

        await TestBed.configureTestingModule({
            imports: [EditionCanvasComponent],
            providers: [
                { provide: CanvasControllerService, useValue: canvasControllerServiceSpy },
                { provide: EditionCanvasRendererService, useValue: canvasRendererServiceSpy },
                { provide: BoardStateService, useValue: boardStateServiceSpy },
                provideZoneChangeDetection({ eventCoalescing: false }),
            ],
        }).compileComponents();

        fixture = TestBed.createComponent(EditionCanvasComponent);
        component = fixture.componentInstance;

        // Create a canvas element
        canvasElement = document.createElement('canvas');
        canvasElement.id = 'canvas';
        fixture.nativeElement.appendChild(canvasElement);

        // Create mock canvas references for component
        (component as any).tilesCanvasRef = { nativeElement: canvasElement };
        (component as any).itemsCanvasRef = { nativeElement: canvasElement };
        (component as any).interactionCanvasRef = { nativeElement: canvasElement };

        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    describe('Computed Properties', () => {
        it('should return correct isInitialized value', () => {
            // Initially false
            (component as any).isInitializedSignal.set(false);
            fixture.detectChanges();
            expect(component.isInitialized()).toBeFalse();

            // Set isInitializedSignal to true directly
            (component as any).isInitializedSignal.set(true);
            fixture.detectChanges();

            // Should be true after setting signal
            expect(component.isInitialized()).toBeTrue();

            // Reset for other tests
            (component as any).isInitializedSignal.set(false);
            fixture.detectChanges();
        });

        it('should return correct isLoading value', () => {
            // When renderer is not ready
            (canvasRendererServiceSpy.isReady as jasmine.Spy).and.returnValue(false);
            fixture.detectChanges();
            expect(component.isLoading()).toBeTrue();

            // When renderer is ready
            (canvasRendererServiceSpy.isReady as jasmine.Spy).and.returnValue(true);
            fixture.detectChanges();
            expect(component.isLoading()).toBeFalse();
        });
    });

    describe('Lifecycle Methods', () => {
        it('should initialize canvas layers after view init', () => {
            component.ngAfterViewInit();
            expect(canvasRendererServiceSpy.initializeCanvasLayers).toHaveBeenCalled();
            expect((component as any).isInitializedSignal()).toBeTrue();
        });

        it('should clean up tooltip timeout on destroy', () => {
            spyOn<any>(component, 'clearTooltipTimeout');
            component.ngOnDestroy();
            expect((component as any).clearTooltipTimeout).toHaveBeenCalled();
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
            // Mock isMouseOverCanvas to return true
            spyOn<any>(component, 'isMouseOverCanvas').and.returnValue(true);

            // When renderer is ready and mouse is over canvas
            (canvasRendererServiceSpy.isReady as jasmine.Spy).and.returnValue(true);
            expect((component as any).canHandleEvent({} as MouseEvent)).toBeTrue();

            // When renderer is not ready
            (canvasRendererServiceSpy.isReady as jasmine.Spy).and.returnValue(false);
            expect((component as any).canHandleEvent({} as MouseEvent)).toBeFalse();

            // When mouse is not over canvas
            (canvasRendererServiceSpy.isReady as jasmine.Spy).and.returnValue(true);
            (component as any).isMouseOverCanvas.and.returnValue(false);
            expect((component as any).canHandleEvent({} as MouseEvent)).toBeFalse();
        });

        it('should correctly identify if mouse is over canvas', () => {
            // Setup canvas elements
            const containerElement = document.createElement('div');
            containerElement.appendChild(canvasElement);

            // Case 1: Target is one of our canvases
            const eventOnCanvas = { target: canvasElement } as unknown as MouseEvent;
            expect((component as any).isMouseOverCanvas(eventOnCanvas)).toBeTrue();

            // Case 2: Target is another canvas but within our container
            const otherCanvas = document.createElement('canvas');
            containerElement.appendChild(otherCanvas);
            const eventOnOtherCanvas = { target: otherCanvas } as unknown as MouseEvent;

            // Setup fixture to use our container
            spyOn((component as any).tilesCanvasRef.nativeElement, 'parentElement').and.returnValue(containerElement);

            expect((component as any).isMouseOverCanvas(eventOnOtherCanvas)).toBeTrue();

            // Case 3: Target is not a canvas or not in our container
            const outsideElement = document.createElement('div');
            const eventOnOutsideElement = { target: outsideElement } as unknown as MouseEvent;
            expect((component as any).isMouseOverCanvas(eventOnOutsideElement)).toBeFalse();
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
    });

    describe('Mouse Events', () => {
        beforeEach(() => {
            // Mock the isMouseOverCanvas method to always return true for our tests
            spyOn<any>(component, 'isMouseOverCanvas').and.callFake((event: MouseEvent) => {
                return event.target === canvasElement;
            });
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
                (component as any).isMouseOverCanvas.and.returnValue(false);

                await component.onMouseDown(event);

                expect(canvasRendererServiceSpy.getGridIndex).not.toHaveBeenCalled();
                expect(canvasControllerServiceSpy.onMouseDown).not.toHaveBeenCalled();
                expect(event.preventDefault).not.toHaveBeenCalled();
            });

            it('should clear tooltip timeout and hide tooltip on mouse down', async () => {
                const event = createMouseEvent('mousedown');
                spyOn<any>(component, 'clearTooltipTimeout');
                spyOn<any>(component, 'hideTooltip');

                await component.onMouseDown(event);

                expect((component as any).clearTooltipTimeout).toHaveBeenCalled();
                expect((component as any).hideTooltip).toHaveBeenCalled();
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
                (component as any).isMouseOverCanvas.and.returnValue(false);

                await component.onMouseMove(event);

                expect(canvasRendererServiceSpy.getGridIndex).not.toHaveBeenCalled();
                expect(canvasControllerServiceSpy.onMouseMove).not.toHaveBeenCalled();
                expect(event.preventDefault).not.toHaveBeenCalled();
            });

            it('should call handleItemHover on mouse move', async () => {
                const event = createMouseEvent('mousemove');
                spyOn<any>(component, 'handleItemHover');

                await component.onMouseMove(event);

                expect((component as any).handleItemHover).toHaveBeenCalledWith(event, mockPosition);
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
                (component as any).isMouseOverCanvas.and.returnValue(false);

                component.onMouseUp(event);

                expect(canvasControllerServiceSpy.onMouseUp).not.toHaveBeenCalled();
                expect(event.preventDefault).not.toHaveBeenCalled();
            });
        });

        describe('Mouse Leave', () => {
            it('should clear tooltip timeout and hide tooltip on mouse leave', () => {
                spyOn<any>(component, 'clearTooltipTimeout');
                spyOn<any>(component, 'hideTooltip');

                component.onMouseLeave();

                expect((component as any).clearTooltipTimeout).toHaveBeenCalled();
                expect((component as any).hideTooltip).toHaveBeenCalled();
            });
        });

        describe('Context Menu', () => {
            it('should prevent default on context menu', () => {
                const event = createMouseEvent('contextmenu');

                component.onContextMenu(event);

                expect(event.preventDefault).toHaveBeenCalled();
            });
        });
    });

    describe('Drag Events', () => {
        describe('Drop', () => {
            it('should handle drop on canvas', async () => {
                const event = createDragEvent('drop');

                await component.onDrop(event);

                expect(canvasRendererServiceSpy.getGridIndex).toHaveBeenCalledWith(TEST_COORDINATE, TEST_COORDINATE);
                expect(canvasControllerServiceSpy.onDrop).toHaveBeenCalledWith(event, mockPosition);
                expect(event.preventDefault).toHaveBeenCalled();
            });

            it('should not handle drop when renderer is not ready', async () => {
                const event = createDragEvent('drop');
                (canvasRendererServiceSpy.isReady as jasmine.Spy).and.returnValue(false);

                await component.onDrop(event);

                expect(canvasRendererServiceSpy.getGridIndex).not.toHaveBeenCalled();
                expect(canvasControllerServiceSpy.onDrop).not.toHaveBeenCalled();
            });
        });

        describe('Drag Over', () => {
            it('should prevent default on drag over', () => {
                const event = createDragEvent('dragover');

                component.onDragOver(event);

                expect(event.preventDefault).toHaveBeenCalled();
            });
        });
    });

    describe('Tooltip Functionality', () => {
        it('should create tooltip for item on hover', fakeAsync(() => {
            const event = createMouseEvent('mousemove');
            const mockItem = { type: ItemType.Flag, position: mockPosition };

            boardStateServiceSpy.findItemAtPosition.and.returnValue(mockItem);

            // Mock getBoundingClientRect to return a dummy rectangle
            spyOn(canvasElement, 'getBoundingClientRect').and.returnValue({ left: 0, top: 0 } as DOMRect);

            (component as any).handleItemHover(event, mockPosition);

            expect((component as any).tooltipTimeoutId).not.toBeNull();
            expect(boardStateServiceSpy.findItemAtPosition).toHaveBeenCalledWith(mockPosition);

            // Fast-forward time to trigger the tooltip
            tick(TOOLTIP_DELAY);

            // Tooltip should be visible now with correct text
            expect(component.tooltip().visible).toBeTrue();
            expect(component.tooltip().text.length).toBeGreaterThan(0);

            // Clean up timeout
            (component as any).clearTooltipTimeout();
        }));

        it('should clear existing tooltip timeout before creating a new one', () => {
            const event = createMouseEvent('mousemove');
            const mockItem = { type: ItemType.Flag, position: mockPosition };

            boardStateServiceSpy.findItemAtPosition.and.returnValue(mockItem);

            // Set a fake timeout ID
            (component as any).tooltipTimeoutId = TEST_TIMEOUT_ID;
            spyOn(window, 'clearTimeout');

            (component as any).handleItemHover(event, mockPosition);

            expect(window.clearTimeout).toHaveBeenCalledWith(TEST_TIMEOUT_ID);
        });

        it('should hide tooltip when no item is found', () => {
            const event = createMouseEvent('mousemove');

            boardStateServiceSpy.findItemAtPosition.and.returnValue(undefined);
            spyOn<any>(component, 'hideTooltip');

            (component as any).handleItemHover(event, mockPosition);

            expect((component as any).hideTooltip).toHaveBeenCalled();
        });

        it('should correctly clear tooltip timeout', () => {
            // Set a fake timeout ID
            (component as any).tooltipTimeoutId = TEST_TIMEOUT_ID;
            spyOn(window, 'clearTimeout');

            (component as any).clearTooltipTimeout();

            expect(window.clearTimeout).toHaveBeenCalledWith(TEST_TIMEOUT_ID);
            expect((component as any).tooltipTimeoutId).toBeNull();
        });

        it('should hide tooltip by updating signal', () => {
            // First set tooltip to visible
            component.tooltip.set({ visible: true, text: 'Test', x: 0, y: 0 });

            (component as any).hideTooltip();

            expect(component.tooltip().visible).toBeFalse();
            // Text and position should remain unchanged
            expect(component.tooltip().text).toBe('Test');
        });
    });
});
*/
