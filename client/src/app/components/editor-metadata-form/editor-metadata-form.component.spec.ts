// import { ComponentFixture, TestBed } from '@angular/core/testing';
// import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
// import { By } from '@angular/platform-browser';
// import { GAME_EDITOR_FORM_CONTROLS, GAME_EDITOR_FORM_ERRORS } from '@app/constants/game-validation-messages.constants';
// import { GameMetadata } from '@app/interfaces/game.interface';
// import { GameMetadataService } from '@app/services/game-metadata.service';
// import { of, Subject } from 'rxjs';
// import { EditorMetadataFormComponent } from './editor-metadata-form.component';

// describe('EditorMetadataFormComponent', () => {
//     let component: EditorMetadataFormComponent;
//     let fixture: ComponentFixture<EditorMetadataFormComponent>;
//     let metadataServiceMock: jasmine.SpyObj<GameMetadataService>;
//     const mockMetadata = { name: 'Test Game', description: 'Test Description' };
//     const mockValidation = {
//         name: { valid: true, errors: [] },
//         description: { valid: true, errors: [] },
//     };

//     beforeEach(async () => {
//         metadataServiceMock = jasmine.createSpyObj('GameMetadataService', [
//             'getCurrentMetadata',
//             'getValidation',
//             'getMetadata',
//             'updateName',
//             'updateDescription',
//         ]);

//         metadataServiceMock.getCurrentMetadata.and.returnValue(mockMetadata);
//         metadataServiceMock.getValidation.and.returnValue(of(mockValidation));
//         metadataServiceMock.getMetadata.and.returnValue(of(mockMetadata));

//         await TestBed.configureTestingModule({
//             imports: [EditorMetadataFormComponent, ReactiveFormsModule],
//             providers: [{ provide: GameMetadataService, useValue: metadataServiceMock }],
//         }).compileComponents();

//         fixture = TestBed.createComponent(EditorMetadataFormComponent);
//         component = fixture.componentInstance;
//         fixture.detectChanges();
//     });

//     it('should create', () => {
//         expect(component).toBeTruthy();
//     });

//     it('should initialize form with current metadata', () => {
//         expect(component.form.get(GAME_EDITOR_FORM_CONTROLS.name)?.value).toBe(mockMetadata.name);
//         expect(component.form.get(GAME_EDITOR_FORM_CONTROLS.description)?.value).toBe(mockMetadata.description);
//     });

//     it('should update name in service when name control changes', () => {
//         const newName = 'New Game Name';
//         component.form.get(GAME_EDITOR_FORM_CONTROLS.name)?.setValue(newName);

//         expect(metadataServiceMock.updateName).toHaveBeenCalledWith(newName);
//     });

//     it('should update description in service when description control changes', () => {
//         const newDescription = 'New Game Description';
//         component.form.get(GAME_EDITOR_FORM_CONTROLS.description)?.setValue(newDescription);

//         expect(metadataServiceMock.updateDescription).toHaveBeenCalledWith(newDescription);
//     });

//     it('should update form when metadata changes', () => {
//         const newMetadata: GameMetadata = { name: 'Updated Name', description: 'Updated Description' };
//         const metadataSubject = new Subject<GameMetadata>();
//         metadataServiceMock.getMetadata.and.returnValue(metadataSubject);

//         // Re-initialize component to use the subject
//         component.ngOnInit();

//         // Emit new metadata
//         metadataSubject.next(newMetadata);

//         expect(component.form.get(GAME_EDITOR_FORM_CONTROLS.name)?.value).toBe(newMetadata.name);
//         expect(component.form.get(GAME_EDITOR_FORM_CONTROLS.description)?.value).toBe(newMetadata.description);
//     });

//     it('should display form error when initialization fails', () => {
//         metadataServiceMock.getCurrentMetadata.and.throwError('Test error');

//         // Re-initialize component to trigger the error
//         component.ngOnInit();
//         fixture.detectChanges();

//         expect(component.formError()).toBe(GAME_EDITOR_FORM_ERRORS.initError);

//         const errorContainer = fixture.debugElement.query(By.css('.form-error-container'));
//         expect(errorContainer).toBeTruthy();
//     });

//     it('should display form error when form controls are not found', () => {
//         // Create a spy on the private method to simulate missing controls
//         // eslint-disable-next-line @typescript-eslint/no-explicit-any
//         spyOn<any>(component, 'setupFormSubscriptions').and.callFake(() => {
//             component.formError.set(GAME_EDITOR_FORM_ERRORS.initError);
//         });

//         // Re-initialize component to trigger the error
//         component.ngOnInit();
//         fixture.detectChanges();

//         expect(component.formError()).toBe(GAME_EDITOR_FORM_ERRORS.initError);
//     });

//     it('should set form error when form controls are missing during subscription setup', () => {
//         // Create a form without the required controls
//         // eslint-disable-next-line @typescript-eslint/no-explicit-any
//         component.form = TestBed.inject(FormBuilder).group({}) as any;

//         // Call the private method directly
//         // eslint-disable-next-line @typescript-eslint/no-explicit-any
//         (component as any).setupFormSubscriptions();

//         expect(component.formError()).toBe(GAME_EDITOR_FORM_ERRORS.initError);
//     });

//     it('should complete destroy$ subject on ngOnDestroy', () => {
//         // eslint-disable-next-line @typescript-eslint/no-explicit-any
//         const destroySpy = spyOn<any>(component['destroy$'], 'complete');

//         component.ngOnDestroy();

//         expect(destroySpy).toHaveBeenCalled();
//     });

//     it('should have character counters for name and description', () => {
//         const nameCounter = fixture.debugElement.query(By.css('#name-counter'));
//         const descriptionCounter = fixture.debugElement.query(By.css('#description-counter'));

//         expect(nameCounter).toBeTruthy();
//         expect(descriptionCounter).toBeTruthy();
//     });

//     it('should correctly calculate nameLength and descriptionLength with normal values', () => {
//         // Test with normal values
//         expect(component.nameLength()).toBe(mockMetadata.name.length);
//         expect(component.descriptionLength()).toBe(mockMetadata.description.length);
//     });

//     it('should handle undefined form controls in computed properties', () => {
//         // Create a new component instance to avoid affecting other tests
//         const testComponent = new EditorMetadataFormComponent(metadataServiceMock, TestBed.inject(FormBuilder));

//         // Set form to undefined
//         // eslint-disable-next-line @typescript-eslint/no-explicit-any
//         testComponent.form = undefined as any;

//         // Now the computed properties should return 0
//         expect(testComponent.nameLength()).toBe(0);
//         expect(testComponent.descriptionLength()).toBe(0);
//     });
// });
