import { signal } from '@angular/core';
import { ComponentFixture, TestBed } from '@angular/core/testing';
import { ReactiveFormsModule } from '@angular/forms';
import { GAME_EDITOR_FORM_CONTROLS } from '@app/constants/game-validation-messages.constants';
import { ValidationErrorType } from '@app/enums/validation.enum';
import { CharacterBuilderService } from '@app/services/character-builder/character-builder.service';
import { CharacterMetadataInputComponent } from './character-metadata-input.component';

// Constants for test values
const TEST_NAME_LENGTH = 8;
const NEW_NAME_LENGTH = 7;
const SHORT_NAME_LENGTH = 3;

fdescribe('CharacterMetadataInputComponent', () => {
    let component: CharacterMetadataInputComponent;
    let fixture: ComponentFixture<CharacterMetadataInputComponent>;
    let mockCharacterBuilderService: jasmine.SpyObj<CharacterBuilderService>;

    beforeEach(async () => {
        // Create mock service
        mockCharacterBuilderService = jasmine.createSpyObj('CharacterBuilderService', ['updateName'], {
            name: signal('TestName'),
            isCharacterLocked: signal(false),
            isNameValid: signal(true),
        });

        await TestBed.configureTestingModule({
            imports: [CharacterMetadataInputComponent, ReactiveFormsModule],
            providers: [{ provide: CharacterBuilderService, useValue: mockCharacterBuilderService }],
        }).compileComponents();

        fixture = TestBed.createComponent(CharacterMetadataInputComponent);
        component = fixture.componentInstance;
        fixture.detectChanges();
    });

    it('should create', () => {
        expect(component).toBeTruthy();
    });

    it('should initialize form with name from CharacterBuilderService', () => {
        const nameControl = component.form.get(GAME_EDITOR_FORM_CONTROLS.name);
        expect(nameControl?.value).toBe('TestName');
        expect(component.nameLength()).toBe(TEST_NAME_LENGTH); // 'TestName' length
    });

    it('should update name in CharacterBuilderService when form value changes', () => {
        const nameControl = component.form.get(GAME_EDITOR_FORM_CONTROLS.name);
        nameControl?.setValue('NewName');
        fixture.detectChanges();

        expect(mockCharacterBuilderService.updateName).toHaveBeenCalledWith('NewName');
        expect(component.nameLength()).toBe(NEW_NAME_LENGTH); // 'NewName' length
    });

    it('should mark form as invalid when name contains spaces', () => {
        const nameControl = component.form.get(GAME_EDITOR_FORM_CONTROLS.name);
        nameControl?.setValue('Test Name');
        fixture.detectChanges();

        expect(nameControl?.invalid).toBeTrue();
        expect(component.isFormControlInvalid()).toBeTrue();

        const errors = component.getNameErrors();
        expect(errors.length).toBeGreaterThan(0);

        // The space could be caught by either the pattern or containsSpace validator
        const hasSpaceError = errors.some((error) => error.type === ValidationErrorType.ContainsSpace || error.type === ValidationErrorType.Pattern);
        expect(hasSpaceError).toBeTrue();
    });

    it('should mark form as invalid when name is too short', () => {
        const nameControl = component.form.get(GAME_EDITOR_FORM_CONTROLS.name);
        nameControl?.setValue('A'); // Too short
        fixture.detectChanges();

        expect(nameControl?.invalid).toBeTrue();
        expect(component.isFormControlInvalid()).toBeTrue();

        const errors = component.getNameErrors();
        expect(errors.length).toBeGreaterThan(0);
        expect(errors.some((e) => e.type === ValidationErrorType.MinLength)).toBeTrue();
    });

    it('should mark form as invalid when name is too long', () => {
        const nameControl = component.form.get(GAME_EDITOR_FORM_CONTROLS.name);
        nameControl?.setValue('ThisNameIsMuchTooLongForTheValidation'); // Too long
        fixture.detectChanges();

        expect(nameControl?.invalid).toBeTrue();
        expect(component.isFormControlInvalid()).toBeTrue();

        const errors = component.getNameErrors();
        expect(errors.length).toBeGreaterThan(0);
        expect(errors.some((e) => e.type === ValidationErrorType.MaxLength)).toBeTrue();
    });

    it('should mark form as invalid when name is empty', () => {
        const nameControl = component.form.get(GAME_EDITOR_FORM_CONTROLS.name);
        nameControl?.setValue('');
        fixture.detectChanges();

        expect(nameControl?.invalid).toBeTrue();
        expect(component.isFormControlInvalid()).toBeTrue();

        const errors = component.getNameErrors();
        expect(errors.length).toBeGreaterThan(0);
        expect(errors.some((e) => e.type === ValidationErrorType.Required)).toBeTrue();
    });

    it('should disable form when character is locked', () => {
        expect(component.form.enabled).toBeTrue();

        // Lock the character
        const signalSpy = mockCharacterBuilderService.isCharacterLocked as unknown;
        (signalSpy as { set(value: boolean): void }).set(true);
        fixture.detectChanges();

        expect(component.form.disabled).toBeTrue();
    });

    it('should enable form when character is unlocked', () => {
        // First lock
        const signalSpy = mockCharacterBuilderService.isCharacterLocked as unknown;
        (signalSpy as { set(value: boolean): void }).set(true);
        fixture.detectChanges();
        expect(component.form.disabled).toBeTrue();

        // Then unlock
        (signalSpy as { set(value: boolean): void }).set(false);
        fixture.detectChanges();

        expect(component.form.enabled).toBeTrue();
    });

    it('should return empty array when no errors exist', () => {
        const nameControl = component.form.get(GAME_EDITOR_FORM_CONTROLS.name);
        nameControl?.setValue('ValidName');
        fixture.detectChanges();

        expect(nameControl?.valid).toBeTrue();
        const errors = component.getNameErrors();
        expect(errors.length).toBe(0);
    });

    it('should throw error if form control is not properly initialized', () => {
        // Access the private method directly using unknown type
        const setupFormSubscriptions = (component as unknown as { setupFormSubscriptions(): void }).setupFormSubscriptions.bind(component);

        // Create a spy on the form.get method to simulate a missing control
        spyOn(component.form, 'get').and.returnValue(null);

        // Now call the method directly
        expect(setupFormSubscriptions).toThrowError('Form control not properly initialized');
    });

    it('should handle pattern validation errors', () => {
        const nameControl = component.form.get(GAME_EDITOR_FORM_CONTROLS.name);
        // Set an invalid value that would trigger pattern validation
        nameControl?.setValue('Test@123'); // Assuming special characters are not allowed
        fixture.detectChanges();

        expect(nameControl?.invalid).toBeTrue();
        expect(component.isFormControlInvalid()).toBeTrue();

        const errors = component.getNameErrors();
        expect(errors.length).toBeGreaterThan(0);
    });

    it('should update isInvalidSignal when isFormControlInvalid is called', () => {
        const nameControl = component.form.get(GAME_EDITOR_FORM_CONTROLS.name);

        // Valid name
        nameControl?.setValue('ValidName');
        fixture.detectChanges();
        component.isFormControlInvalid();
        expect(component.isInvalid()).toBeFalse();

        // Invalid name
        nameControl?.setValue('');
        fixture.detectChanges();
        component.isFormControlInvalid();
        expect(component.isInvalid()).toBeTrue();
    });

    it('should handle multiple validation errors', () => {
        const nameControl = component.form.get(GAME_EDITOR_FORM_CONTROLS.name);
        // Set a value that triggers multiple validation errors but not spaces
        nameControl?.setValue('a'); // Too short
        fixture.detectChanges();

        // Ensure the control is invalid
        expect(nameControl?.invalid).toBeTrue();

        // Get errors
        const errors = component.getNameErrors();

        // Should have collected error types
        expect(errors.length).toBeGreaterThan(0);
        expect(errors.some((e) => e.type === ValidationErrorType.MinLength)).toBeTrue();
    });

    it('should handle pattern validation errors with specific error types', () => {
        // Access the private method directly using unknown type
        const collectValidationErrors = (
            component as unknown as {
                collectValidationErrors(control: { errors: Record<string, boolean> | null; value: string }, errors: { type: string }[]): void;
            }
        ).collectValidationErrors.bind(component);

        // Create a mock control with pattern errors
        const mockControl = {
            errors: {
                [ValidationErrorType.Pattern]: true,
                [ValidationErrorType.MaxLength]: true,
            },
            value: 'ValidName',
        };

        const errors: { type: string }[] = [];
        collectValidationErrors(mockControl, errors);

        expect(errors.length).toBe(2);
        expect(errors.some((e) => e.type === ValidationErrorType.Pattern)).toBeTrue();
        expect(errors.some((e) => e.type === ValidationErrorType.MaxLength)).toBeTrue();
    });

    it('should handle control with no errors in collectValidationErrors', () => {
        // Access the private method directly using unknown type
        const collectValidationErrors = (
            component as unknown as {
                collectValidationErrors(control: { errors: Record<string, boolean> | null; value: string }, errors: { type: string }[]): void;
            }
        ).collectValidationErrors.bind(component);

        // Create a mock control with no errors
        const mockControl = {
            errors: null,
            value: 'ValidName',
        };

        const errors: { type: string }[] = [];
        collectValidationErrors(mockControl, errors);

        expect(errors.length).toBe(0);
    });

    it('should handle form value changes correctly', () => {
        const nameControl = component.form.get(GAME_EDITOR_FORM_CONTROLS.name);

        // Verify initial state
        expect(component.nameLength()).toBe(TEST_NAME_LENGTH); // 'TestName' length

        // Change value
        nameControl?.setValue('NewValue');
        fixture.detectChanges();

        // Verify updated state
        expect(component.nameLength()).toBe(TEST_NAME_LENGTH); // 'NewValue' length
        expect(mockCharacterBuilderService.updateName).toHaveBeenCalledWith('NewValue');
    });

    // Tests spécifiques pour updateNameLength
    it('should update name length when value changes', () => {
        // Access the private method directly
        const updateNameLength = (component as unknown as { updateNameLength(): void }).updateNameLength.bind(component);

        // Initial length
        expect(component.nameLength()).toBe(TEST_NAME_LENGTH); // 'TestName'

        // Change value and call method directly
        const nameControl = component.form.get(GAME_EDITOR_FORM_CONTROLS.name);
        nameControl?.setValue('ABC');
        updateNameLength();

        // Verify length was updated
        expect(component.nameLength()).toBe(SHORT_NAME_LENGTH);
    });

    it('should handle null or undefined value in updateNameLength', () => {
        // Access the private method directly
        const updateNameLength = (component as unknown as { updateNameLength(): void }).updateNameLength.bind(component);

        // Create a mock control with null value
        const mockControl = jasmine.createSpyObj('FormControl', [], { value: null });
        spyOn(component.form, 'get').and.returnValue(mockControl);

        // Call the method
        updateNameLength();

        // Should default to 0
        expect(component.nameLength()).toBe(0);
    });

    it('should handle missing form control in updateNameLength', () => {
        // Access the private method directly
        const updateNameLength = (component as unknown as { updateNameLength(): void }).updateNameLength.bind(component);

        // Mock form.get to return null (no control)
        spyOn(component.form, 'get').and.returnValue(null);

        // Call the method
        updateNameLength();

        // Should default to 0
        expect(component.nameLength()).toBe(0);
    });

    // Tests spécifiques pour isFormControlInvalid
    it('should correctly identify valid control in isFormControlInvalid', () => {
        const nameControl = component.form.get(GAME_EDITOR_FORM_CONTROLS.name);

        // Set valid value
        nameControl?.setValue('ValidName');
        nameControl?.markAsTouched();
        fixture.detectChanges();

        // Should be valid
        expect(component.isFormControlInvalid()).toBeFalse();
        expect(component.isInvalid()).toBeFalse();
    });

    it('should correctly identify invalid but untouched control in isFormControlInvalid', () => {
        const nameControl = component.form.get(GAME_EDITOR_FORM_CONTROLS.name);

        // Set invalid value but don't mark as touched
        nameControl?.setValue('');
        nameControl?.markAsUntouched();
        nameControl?.markAsPristine();
        fixture.detectChanges();

        // Should be considered valid because untouched
        expect(component.isFormControlInvalid()).toBeFalse();
        expect(component.isInvalid()).toBeFalse();
    });

    it('should correctly identify invalid and touched control in isFormControlInvalid', () => {
        const nameControl = component.form.get(GAME_EDITOR_FORM_CONTROLS.name);

        // Set invalid value and mark as touched
        nameControl?.setValue('');
        nameControl?.markAsTouched();
        fixture.detectChanges();

        // Should be invalid
        expect(component.isFormControlInvalid()).toBeTrue();
        expect(component.isInvalid()).toBeTrue();
    });

    it('should correctly identify invalid and dirty control in isFormControlInvalid', () => {
        const nameControl = component.form.get(GAME_EDITOR_FORM_CONTROLS.name);

        // Set invalid value and mark as dirty
        nameControl?.setValue('');
        nameControl?.markAsDirty();
        fixture.detectChanges();

        // Should be invalid
        expect(component.isFormControlInvalid()).toBeTrue();
        expect(component.isInvalid()).toBeTrue();
    });

    it('should handle missing form control in isFormControlInvalid', () => {
        // Mock form.get to return null (no control)
        spyOn(component.form, 'get').and.returnValue(null);

        // Should default to false (not invalid)
        expect(component.isFormControlInvalid()).toBeFalse();
        expect(component.isInvalid()).toBeFalse();
    });

    it('should initialize form as enabled when character is not locked', () => {
        // Create a new component instance with isCharacterLocked initially set to false
        TestBed.resetTestingModule();

        const newMockCharacterBuilderService = jasmine.createSpyObj('CharacterBuilderService', ['updateName'], {
            name: signal('TestName'),
            isCharacterLocked: signal(false), // Start with unlocked
            isNameValid: signal(true),
        });

        TestBed.configureTestingModule({
            imports: [CharacterMetadataInputComponent, ReactiveFormsModule],
            providers: [{ provide: CharacterBuilderService, useValue: newMockCharacterBuilderService }],
        }).compileComponents();

        const newFixture = TestBed.createComponent(CharacterMetadataInputComponent);
        const newComponent = newFixture.componentInstance;
        newFixture.detectChanges();

        // Assert form is enabled directly after initialization
        expect(newComponent.form.enabled).toBeTrue();

        // Verify explicitly the "enabled" state rather than just "not disabled"
        expect(newComponent.form.status).not.toBe('DISABLED');
    });
});
