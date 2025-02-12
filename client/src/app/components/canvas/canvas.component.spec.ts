/* eslint-disable */
import { SimpleChange } from '@angular/core';
import { ComponentFixture, TestBed, fakeAsync, tick } from '@angular/core/testing';

import { CANVAS_SIZE, ItemDeletionEvent, ItemDragEvent } from '@app/constants/edition-view.constant';
import { CanvasControllerService } from '@app/services/canvas-controller.service';
import { GameDto } from '@common/dto/game.dto';
import { ItemType, Position } from '@common/interfaces/map-grid.interface';
import { CanvasComponent } from './canvas.component';

const TIME_OUT_TIME = 500;
describe('CanvasComponent', () => {
    let component: CanvasComponent;
    let fixture: ComponentFixture<CanvasComponent>;
    let canvasControllerServiceSpy: jasmine.SpyObj<CanvasControllerService>;
    let canvasElement: HTMLCanvasElement;

    beforeEach(async () => {
        const spy = jasmine.createSpyObj('CanvasControllerService', ['load', 'onMouseDown', 'onMouseHover', 'onMouseMove', 'onMouseUp', 'onDrop']);

        await TestBed.configureTestingModule({
            imports: [CanvasComponent],
            providers: [{ provide: CanvasControllerService, useValue: spy }],
        })
            .overrideComponent(CanvasComponent, {
                set: { template: '<canvas #canvasRef></canvas>' },
            })
            .compileComponents();

        fixture = TestBed.createComponent(CanvasComponent);
        component = fixture.componentInstance;
        canvasControllerServiceSpy = TestBed.inject(CanvasControllerService) as jasmine.SpyObj<CanvasControllerService>;
        component.game = {} as GameDto;
        fixture.detectChanges();
        canvasElement = fixture.nativeElement.querySelector('canvas');
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    describe('Lifecycle hooks and updateCanvas', () => {
        it('should set canvas dimensions and call canvasController.load on ngAfterViewInit', () => {
            component.game = {} as GameDto;
            component.ngAfterViewInit();

            expect(canvasElement.width).toEqual(CANVAS_SIZE);
            expect(canvasElement.height).toEqual(CANVAS_SIZE);
            expect(canvasControllerServiceSpy.load).toHaveBeenCalledWith(canvasElement, component.game);
        });

        it('should call updateCanvas when board input changes (ngOnChanges)', () => {
            const updateCanvasSpy = spyOn(component as unknown, 'updateCanvas');
            component.ngOnChanges({
                board: new SimpleChange(null, component.game, true),
            });
            expect(updateCanvasSpy).toHaveBeenCalled();
        });
    });

    describe('Event Handlers', () => {
        describe('onMouseDown', () => {
            it('should call canvasController.onMouseDown and emit itemDeleted when event is on canvas', () => {
                // Create a dummy MouseEvent where event.target equals the canvas element.
                const dummyEvent = {
                    target: canvasElement,
                    preventDefault: jasmine.createSpy('preventDefault'),
                } as unknown as MouseEvent;

                // Create a dummy deletion event to be returned by the service.
                const dummyDeletionEvent: ItemDeletionEvent = {} as ItemDeletionEvent;
                canvasControllerServiceSpy.onMouseDown.and.returnValue(dummyDeletionEvent);

                spyOn(component.itemDeleted, 'emit');
                component.onMouseDown(dummyEvent);

                expect(canvasControllerServiceSpy.onMouseDown).toHaveBeenCalledWith(dummyEvent);
                expect(component.itemDeleted.emit).toHaveBeenCalledWith(dummyDeletionEvent);
                expect(dummyEvent.preventDefault).toHaveBeenCalled();
            });

            it('should do nothing if the event target is not the canvas', () => {
                const dummyEvent = {
                    target: {} as HTMLCanvasElement,
                    preventDefault: jasmine.createSpy('preventDefault'),
                } as unknown as MouseEvent;

                component.onMouseDown(dummyEvent);
                expect(canvasControllerServiceSpy.onMouseDown).not.toHaveBeenCalled();
                // No preventDefault call because the event was ignored.
                expect(dummyEvent.preventDefault).not.toHaveBeenCalled();
            });
        });

        describe('onMouseMove', () => {
            it('should call setTooltipWithDelay when canvasController.onMouseHover returns an item', fakeAsync(() => {
                const dummyEvent = {
                    target: canvasElement,
                    clientX: 100,
                    clientY: 150,
                    preventDefault: jasmine.createSpy('preventDefault'),
                } as unknown as MouseEvent;

                const dummyItem = { type: 'testType', position: { x: 10, y: 20 } } as unknown as { type: ItemType; position: Position };
                canvasControllerServiceSpy.onMouseHover.and.returnValue(dummyItem);

                component.onMouseMove(dummyEvent);
                tick(TIME_OUT_TIME);

                expect(component.hoveredItem).toEqual(dummyItem);
                expect(component.tooltipPosition).toEqual({ x: 100, y: 150 });
                expect(canvasControllerServiceSpy.onMouseMove).toHaveBeenCalledWith(dummyEvent);
                expect(dummyEvent.preventDefault).toHaveBeenCalled();
            }));

            it('should clear tooltip when canvasController.onMouseHover returns null', () => {
                const dummyEvent = {
                    target: canvasElement,
                    clientX: 200,
                    clientY: 250,
                    preventDefault: jasmine.createSpy('preventDefault'),
                } as unknown as MouseEvent;

                canvasControllerServiceSpy.onMouseHover.and.returnValue(null);
                component.hoveredItem = { type: 'potion', position: { row: 0, col: 0 } };

                component.onMouseMove(dummyEvent);

                expect(component.hoveredItem).toBeNull();
                expect(canvasControllerServiceSpy.onMouseMove).toHaveBeenCalledWith(dummyEvent);
                expect(dummyEvent.preventDefault).toHaveBeenCalled();
            });

            it('should do nothing if the mouse event is not over the canvas', () => {
                const dummyEvent = {
                    target: {} as HTMLCanvasElement,
                    preventDefault: jasmine.createSpy('preventDefault'),
                } as unknown as MouseEvent;

                component.onMouseMove(dummyEvent);
                expect(canvasControllerServiceSpy.onMouseMove).not.toHaveBeenCalled();
                expect(dummyEvent.preventDefault).not.toHaveBeenCalled();
            });
        });

        describe('onMouseUpWindow', () => {
            it('should call canvasController.onMouseUp if event is over canvas', () => {
                const dummyEvent = {
                    target: canvasElement,
                    preventDefault: jasmine.createSpy('preventDefault'),
                } as unknown as MouseEvent;

                component.onMouseUpWindow(dummyEvent);
                expect(canvasControllerServiceSpy.onMouseUp).toHaveBeenCalledWith(dummyEvent);
                expect(dummyEvent.preventDefault).toHaveBeenCalled();
            });

            it('should do nothing if event is not over the canvas', () => {
                const dummyEvent = {
                    target: {} as HTMLCanvasElement,
                    preventDefault: jasmine.createSpy('preventDefault'),
                } as unknown as MouseEvent;

                component.onMouseUpWindow(dummyEvent);
                expect(canvasControllerServiceSpy.onMouseUp).not.toHaveBeenCalled();
                expect(dummyEvent.preventDefault).not.toHaveBeenCalled();
            });
        });

        describe('onDrop', () => {
            it('should emit dragCompleted if canvasController.onDrop returns a result', () => {
                const dummyDragEvent = {
                    preventDefault: jasmine.createSpy('preventDefault'),
                } as unknown as DragEvent;

                const dummyDropResult: ItemDragEvent = {} as ItemDragEvent;
                canvasControllerServiceSpy.onDrop.and.returnValue(dummyDropResult);
                spyOn(component.dragCompleted, 'emit');

                component.onDrop(dummyDragEvent);
                expect(canvasControllerServiceSpy.onDrop).toHaveBeenCalledWith(dummyDragEvent);
                expect(component.dragCompleted.emit).toHaveBeenCalledWith(dummyDropResult);
            });

            it('should not emit dragCompleted if canvasController.onDrop returns null', () => {
                const dummyDragEvent = {
                    preventDefault: jasmine.createSpy('preventDefault'),
                } as unknown as DragEvent;

                canvasControllerServiceSpy.onDrop.and.returnValue(null);
                spyOn(component.dragCompleted, 'emit');

                component.onDrop(dummyDragEvent);
                expect(canvasControllerServiceSpy.onDrop).toHaveBeenCalledWith(dummyDragEvent);
                expect(component.dragCompleted.emit).not.toHaveBeenCalled();
            });
        });

        describe('onDragOver', () => {
            it('should prevent default on dragover event', () => {
                const dummyDragEvent = {
                    preventDefault: jasmine.createSpy('preventDefault'),
                } as unknown as DragEvent;
                component.onDragOver(dummyDragEvent);
                expect(dummyDragEvent.preventDefault).toHaveBeenCalled();
            });
        });

        describe('onContextMenu', () => {
            it('should prevent default on contextmenu event', () => {
                const dummyMouseEvent = {
                    preventDefault: jasmine.createSpy('preventDefault'),
                } as unknown as MouseEvent;
                component.onContextMenu(dummyMouseEvent);
                expect(dummyMouseEvent.preventDefault).toHaveBeenCalled();
            });
        });
    });

    describe('Utility Methods', () => {
        it('getTooltipText should return the hovered item type if it exists', () => {
            component.hoveredItem = { type: 'potion', position: { row: 0, col: 0 } };
            expect(component.getTooltipText()).toEqual('potion');
        });

        it('getTooltipText should return an empty string if no hovered item', () => {
            component.hoveredItem = null;
            expect(component.getTooltipText()).toEqual('');
        });
    });
});
