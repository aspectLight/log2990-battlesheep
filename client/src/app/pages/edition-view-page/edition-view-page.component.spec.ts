// import { ChangeDetectorRef, Component } from '@angular/core';
// import { ComponentFixture, TestBed } from '@angular/core/testing';
// import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
// import { ActivatedRoute } from '@angular/router';
// import { of, Subject } from 'rxjs';

// import { EventEmitter } from '@angular/core';
// import { CanvasComponent } from '@app/components/canvas/canvas.component';
// import { BoardErrorsList, BoardGrid, DraggableItem, mockBoard } from '@app/constants/edition-view.constant';
// import { EditionViewPageService } from '@app/services/edition-view-page.service';
// import { GameManagementService } from '@app/services/game-management.service';
// import { GameDto } from '@common/dto/game.dto';
// import { EditionViewPageComponent } from './edition-view-page.component';

// export interface ItemDragEvent {
//     x: number;
//     y: number;
//     state: string; // or a more specific type
//     type: string; // or a more specific type
// }

// @Component({
//     selector: 'app-canvas',
//     template: '',
// })
// export class FakeCanvasComponent extends CanvasComponent {
//     // Provide dummy implementations for required properties.
//     canvasRef: any = null;
//     dragCompleted: EventEmitter<any> = new EventEmitter();
//     itemDeleted: EventEmitter<any> = new EventEmitter();
//     board: any = null;

//     isValid(): BoardErrorsList {
//         return [];
//     }

//     reset(): void {
//         // Provide a dummy implementation.
//     }
// }

// describe('EditionViewPageComponent', () => {
//     let component: EditionViewPageComponent;
//     let fixture: ComponentFixture<EditionViewPageComponent>;

//     // Stubs for our dependencies:
//     let activatedRouteStub: Partial<ActivatedRoute>;
//     let gameManagementServiceStub: Partial<GameManagementService>;
//     let editionViewPageServiceStub: Partial<EditionViewPageService>;
//     let changeDetectorRefStub: Partial<ChangeDetectorRef>;

//     beforeEach(async () => {
//         // Simulate a route with no id for non‑edit mode.
//         const paramMapSubject = new Subject<any>();
//         activatedRouteStub = {
//             paramMap: paramMapSubject.asObservable(),
//             //   snapshot: { paramMap: { get: (key: string) => null } }
//         };

//         // Stub for GameManagementService: when getGame is called, return an observable with a fake game.
//         gameManagementServiceStub = {
//             getGame: jasmine.createSpy('getGame').and.returnValue(
//                 of({
//                     gameMode: 'CLASSIC',
//                     tiles: mockBoard.tiles,
//                     items: mockBoard.items,
//                     size: mockBoard.size,
//                 } as unknown as GameDto),
//             ),
//         };

//         // Stub for EditionViewPageService.
//         editionViewPageServiceStub = {
//             adjustDraggableItems: jasmine.createSpy('adjustDraggableItems').and.returnValue([] as DraggableItem[]),
//         };

//         // Create a stub for ChangeDetectorRef.
//         changeDetectorRefStub = {
//             detectChanges: jasmine.createSpy('detectChanges'),
//         };

//         await TestBed.configureTestingModule({
//             declarations: [
//                 EditionViewPageComponent,
//                 FakeCanvasComponent, // use our fake for CanvasComponent
//             ],
//             imports: [ReactiveFormsModule],
//             providers: [
//                 FormBuilder,
//                 { provide: ActivatedRoute, useValue: activatedRouteStub },
//                 { provide: GameManagementService, useValue: gameManagementServiceStub },
//                 { provide: EditionViewPageService, useValue: editionViewPageServiceStub },
//                 { provide: ChangeDetectorRef, useValue: changeDetectorRefStub },
//             ],
//         }).compileComponents();
//     });

//     beforeEach(() => {
//         fixture = TestBed.createComponent(EditionViewPageComponent);
//         component = fixture.componentInstance;
//         // Manually set the ViewChild property with an instance of FakeCanvasComponent.
//         component.canvasComponent = TestBed.createComponent(FakeCanvasComponent).componentInstance;
//         fixture.detectChanges();
//     });

//     it('should create', () => {
//         expect(component).toBeTruthy();
//     });

//     describe('ngAfterViewInit', () => {
//         it('should set board and draggableItems in non-edit mode', () => {
//             // For non-edit mode, no "id" is provided via route.
//             component.ngAfterViewInit();
//             expect(component.canvasGrid).toEqual(mockBoard);
//             expect(editionViewPageServiceStub.adjustDraggableItems).toHaveBeenCalledWith(mockBoard);
//             expect(changeDetectorRefStub.detectChanges).toHaveBeenCalled();
//         });

//         it('should load game and set board in edit mode', () => {
//             // Simulate edit mode by providing an id via route.
//             // For simplicity, we directly set the private properties.
//             (component as any).isEditMode = true;
//             (component as any).gameId = '123';

//             component.ngAfterViewInit();

//             expect(gameManagementServiceStub.getGame).toHaveBeenCalledWith('123');
//             expect(component.canvasGrid).toEqual({
//                 mode: 'CLASSIC',
//                 tiles: mockBoard.tiles,
//                 items: mockBoard.items,
//                 size: mockBoard.size,
//             } as unknown as BoardGrid);
//             expect(changeDetectorRefStub.detectChanges).toHaveBeenCalled();
//         });
//     });

//     describe('save', () => {
//         it('should set success message if canvasComponent returns no errors', () => {
//             // Simulate canvasComponent returning an empty error list.
//             component.canvasComponent = {
//                 isValid: () => [],
//                 reset: () => {},
//             } as unknown as CanvasComponent;

//             component.save();
//             expect(component.errorMessages).toEqual([]);
//             expect(component.errorMessage).toBe('Sauvegarde réussie !');
//         });

//         it('should set error message if canvasComponent is not available', () => {
//             component.canvasComponent = undefined as any;
//             component.save();
//             expect(component.errorMessages).toEqual([]);
//             expect(component.errorMessage).toBe('CanvasComponent is not available.');
//         });
//     });

//     describe('reset', () => {
//         it('should call reset on canvasComponent', () => {
//             const resetSpy = spyOn(component.canvasComponent, 'reset');
//             component.reset();
//             expect(resetSpy).toHaveBeenCalled();
//         });
//     });

//     describe('Form initialization', () => {
//         it('should initialize the form with name and description controls', () => {
//             expect(component.form.contains('name')).toBeTrue();
//             expect(component.form.contains('description')).toBeTrue();
//         });
//     });
// });
