/* eslint-disable @typescript-eslint/no-explicit-any */
/* eslint-disable no-magic-numbers */
import { ComponentFixture, fakeAsync, TestBed, tick } from '@angular/core/testing';
import { FormBuilder, ReactiveFormsModule } from '@angular/forms';
import { GAME_EDITOR_FORM_CONTROLS, GAME_EDITOR_FORM_ERRORS } from '@app/constants/game-validation-messages.constants';
import { GameMetadata, GameMetadataValidation } from '@app/interfaces/game/game-config.interface';
import { GameMetadataService } from '@app/services/game-metadata/game-metadata.service';
import { of, Subject } from 'rxjs';
import { EditorMetadataFormComponent } from './editor-metadata-form.component';

const MAX_NAME_LENGTH_PLUS_ONE = 51;
const MAX_DESCRIPTION_LENGTH_PLUS_ONE = 201;

fdescribe('EditorMetadataFormComponent', () => {
    let component: EditorMetadataFormComponent;
    let fixture: ComponentFixture<EditorMetadataFormComponent>;
    let metadataServiceMock: jasmine.SpyObj<GameMetadataService>;

    const mockMetadata: GameMetadata = {
        name: 'Test Game',
        description: 'Test Description',
    };

    const mockValidation: GameMetadataValidation = {
        name: { valid: true, errors: [] },
        description: { valid: true, errors: [] },
    };

    beforeEach(async () => {
        metadataServiceMock = jasmine.createSpyObj('GameMetadataService', [
            'getCurrentMetadata',
            'getValidation',
            'getMetadata',
            'updateName',
            'updateDescription',
        ]);

        metadataServiceMock.getCurrentMetadata.and.returnValue(mockMetadata);
        metadataServiceMock.getValidation.and.returnValue(of(mockValidation));
        metadataServiceMock.getMetadata.and.returnValue(of(mockMetadata));

        await TestBed.configureTestingModule({
            imports: [EditorMetadataFormComponent, ReactiveFormsModule],
            providers: [{ provide: GameMetadataService, useValue: metadataServiceMock }],
        }).compileComponents();

        fixture = TestBed.createComponent(EditorMetadataFormComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    describe('Initialization', () => {
        it('should initialize form with current metadata', () => {
            expect(component.form.get(GAME_EDITOR_FORM_CONTROLS.name)?.value).toBe(mockMetadata.name);
            expect(component.form.get(GAME_EDITOR_FORM_CONTROLS.description)?.value).toBe(mockMetadata.description);
        });

        it('should initialize character counters', () => {
            expect(component.nameLength()).toBe(mockMetadata.name.length);
            expect(component.descriptionLength()).toBe(mockMetadata.description.length);
        });

        it('should set up validation observables', () => {
            let nameInvalid = false;
            let descriptionInvalid = false;

            component.isNameInvalid$.subscribe((value) => (nameInvalid = value));
            component.isDescriptionInvalid$.subscribe((value) => (descriptionInvalid = value));

            expect(nameInvalid).toBeFalse();
            expect(descriptionInvalid).toBeFalse();
        });

        it('should handle initialization error gracefully', () => {
            metadataServiceMock.getCurrentMetadata.and.throwError('Test error');

            const newComponent = new EditorMetadataFormComponent(metadataServiceMock, TestBed.inject(FormBuilder));
            newComponent.ngOnInit();

            expect(newComponent.formError()).toBe(GAME_EDITOR_FORM_ERRORS.initError);
            expect(newComponent.hasError()).toBeTrue();
        });
    });

    describe('Form Updates', () => {
        it('should update name in service when name control changes', fakeAsync(() => {
            const newName = 'New Game Name';
            component.form.get(GAME_EDITOR_FORM_CONTROLS.name)?.setValue(newName);
            tick();

            expect(metadataServiceMock.updateName).toHaveBeenCalledWith(newName);
            expect(component.nameLength()).toBe(newName.length);
        }));

        it('should update description in service when description control changes', fakeAsync(() => {
            const newDescription = 'New Game Description';
            component.form.get(GAME_EDITOR_FORM_CONTROLS.description)?.setValue(newDescription);
            tick();

            expect(metadataServiceMock.updateDescription).toHaveBeenCalledWith(newDescription);
            expect(component.descriptionLength()).toBe(newDescription.length);
        }));

        it('should update form when metadata changes', () => {
            const newMetadata: GameMetadata = {
                name: 'Updated Name',
                description: 'Updated Description',
            };
            const metadataSubject = new Subject<GameMetadata>();
            metadataServiceMock.getMetadata.and.returnValue(metadataSubject);

            // Re-initialize component to use the subject
            component.ngOnInit();

            // Emit new metadata
            metadataSubject.next(newMetadata);

            expect(component.form.get(GAME_EDITOR_FORM_CONTROLS.name)?.value).toBe(newMetadata.name);
            expect(component.form.get(GAME_EDITOR_FORM_CONTROLS.description)?.value).toBe(newMetadata.description);
            expect(component.nameLength()).toBe(newMetadata.name.length);
            expect(component.descriptionLength()).toBe(newMetadata.description.length);
        });
    });

    describe('Validation', () => {
        let validationSubject: Subject<GameMetadataValidation>;

        beforeEach(() => {
            // Create a fresh validation subject for each test
            validationSubject = new Subject<GameMetadataValidation>();
            metadataServiceMock.getValidation.and.returnValue(validationSubject);

            // Reset component to clear previous subscriptions
            fixture = TestBed.createComponent(EditorMetadataFormComponent);
            component = fixture.componentInstance;
            fixture.detectChanges();
        });

        it('should show name validation errors when name is invalid', fakeAsync(() => {
            const invalidValidation: GameMetadataValidation = {
                name: { valid: false, errors: ['Name is required'] },
                description: { valid: true, errors: [] },
            };

            // First capture the current value
            let isNameInvalid = false;
            const subscription = component.isNameInvalid$.subscribe((value) => {
                isNameInvalid = value;
            });

            // Initially should be false
            expect(isNameInvalid).toBeFalse();

            // Emit the invalid validation
            validationSubject.next(invalidValidation);
            tick();

            // Now should be true
            expect(isNameInvalid).toBeTrue();

            // Clean up
            subscription.unsubscribe();
        }));

        it('should show description validation errors when description is invalid', fakeAsync(() => {
            const invalidValidation: GameMetadataValidation = {
                name: { valid: true, errors: [] },
                description: { valid: false, errors: ['Description is required'] },
            };

            // First capture the current value
            let isDescriptionInvalid = false;
            const subscription = component.isDescriptionInvalid$.subscribe((value) => {
                isDescriptionInvalid = value;
            });

            // Initially should be false
            expect(isDescriptionInvalid).toBeFalse();

            // Emit the invalid validation
            validationSubject.next(invalidValidation);
            tick();

            // Now should be true
            expect(isDescriptionInvalid).toBeTrue();

            // Clean up
            subscription.unsubscribe();
        }));
    });

    describe('Error Handling', () => {
        it('should display form error when initialization fails', () => {
            metadataServiceMock.getCurrentMetadata.and.throwError('Test error');

            // Re-initialize component to trigger the error
            component.ngOnInit();
            fixture.detectChanges();

            expect(component.formError()).toBe(GAME_EDITOR_FORM_ERRORS.initError);
            expect(component.hasError()).toBeTrue();
        });

        it('should set form error when form controls are missing during subscription setup', () => {
            // Create a form without the required controls
            component.form = TestBed.inject(FormBuilder).group({}) as any;

            // Call the private method directly
            (component as any).setupFormSubscriptions();

            expect(component.formError()).toBe(GAME_EDITOR_FORM_ERRORS.initError);
            expect(component.hasError()).toBeTrue();
        });

        it('should handle missing form controls in updateCharacterCounts', () => {
            // Create a form without the required controls
            component.form = TestBed.inject(FormBuilder).group({}) as any;

            // Reset signals
            component.nameLength.set(0);
            component.descriptionLength.set(0);

            // Call the private method directly
            (component as any).updateCharacterCounts();

            // Should default to empty string lengths
            expect(component.nameLength()).toBe(0);
            expect(component.descriptionLength()).toBe(0);
        });
    });

    describe('Cleanup', () => {
        it('should complete destroy$ subject on ngOnDestroy', () => {
            const nextSpy = spyOn<any>(component['destroy$'], 'next');
            const completeSpy = spyOn<any>(component['destroy$'], 'complete');

            component.ngOnDestroy();

            expect(nextSpy).toHaveBeenCalled();
            expect(completeSpy).toHaveBeenCalled();
        });
    });

    describe('Name Control', () => {
        it('should create name control with validators', () => {
            const nameControl = (component as any).createNameControl('Test');

            expect(nameControl.value).toBe('Test');
            expect(nameControl.valid).toBeTrue();

            // Test required validator
            nameControl.setValue('');
            expect(nameControl.valid).toBeFalse();
            expect(nameControl.errors?.['required']).toBeTruthy();

            // Test minLength validator
            nameControl.setValue('A');
            expect(nameControl.valid).toBeFalse();
            expect(nameControl.errors?.['minlength']).toBeTruthy();

            // Test maxLength validator
            const longName = 'A'.repeat(MAX_NAME_LENGTH_PLUS_ONE); // Using max length + 1
            nameControl.setValue(longName);
            expect(nameControl.valid).toBeFalse();
            expect(nameControl.errors?.['maxlength']).toBeTruthy();

            // Test pattern validator
            nameControl.setValue('Invalid@Name');
            expect(nameControl.valid).toBeFalse();
            expect(nameControl.errors?.['pattern']).toBeTruthy();
        });
    });

    describe('Description Control', () => {
        it('should create description control with validators', () => {
            // Use a value that meets all validation requirements
            // According to constants, description length must be 6-15 characters
            const testDescription = 'Valid Descr'; // 11 characters - valid length
            const descriptionControl = (component as any).createDescriptionControl(testDescription);

            expect(descriptionControl.value).toBe(testDescription);
            expect(descriptionControl.valid).toBeTrue();

            // Test required validator
            descriptionControl.setValue('');
            expect(descriptionControl.valid).toBeFalse();
            expect(descriptionControl.errors?.['required']).toBeTruthy();

            // Test minLength validator - description min length is 6
            descriptionControl.setValue('Short'); // 5 characters - too short
            expect(descriptionControl.valid).toBeFalse();
            expect(descriptionControl.errors?.['minlength']).toBeTruthy();

            // Test maxLength validator
            const longDescription = 'A'.repeat(MAX_DESCRIPTION_LENGTH_PLUS_ONE);
            descriptionControl.setValue(longDescription);
            expect(descriptionControl.valid).toBeFalse();
            expect(descriptionControl.errors?.['maxlength']).toBeTruthy();
        });
    });

    describe('Computed Signals', () => {
        it('should compute hasError correctly', () => {
            // Initially false
            expect(component.hasError()).toBeFalse();

            // Set an error
            component.formError.set('Test error');
            expect(component.hasError()).toBeTrue();

            // Clear error
            component.formError.set(null);
            expect(component.hasError()).toBeFalse();
        });
    });
});
