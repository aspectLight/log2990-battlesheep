import { CommonModule } from '@angular/common';
import { Component, DestroyRef, WritableSignal, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { CharacterBuilderService } from '@app/services/character/character-builder.service';

const CHARACTER_NAME_MIN_LENGTH = 3;
const CHARACTER_NAME_MAX_LENGTH = 10;
const CHARACTER_NAME_PATTERN = /^[a-zA-Z0-9-]+$/;
const NO_SPACES_PATTERN = /^\S*$/;

enum ValidationErrorType {
    Required = 'required',
    MinLength = 'minlength',
    MaxLength = 'maxlength',
    Pattern = 'pattern',
    ContainsSpace = 'containsSpace',
}

interface CharacterInputValidationError {
    type: ValidationErrorType;
    message: string;
}

interface NameForm {
    name: FormControl<string>;
}

const ERROR_MESSAGES: Record<ValidationErrorType, string> = {
    [ValidationErrorType.Required]: 'Name is required',
    [ValidationErrorType.MinLength]: `Le nom doit comporter au moins ${CHARACTER_NAME_MIN_LENGTH} caractères`,
    [ValidationErrorType.MaxLength]: `Le nom ne peut pas dépasser ${CHARACTER_NAME_MAX_LENGTH} caractères`,
    [ValidationErrorType.Pattern]: 'Le nom ne peut contenir que des lettres, des chiffres et des tirets',
    [ValidationErrorType.ContainsSpace]: "Le nom ne peut pas contenir d'espaces",
};

const FORM_CONTROLS = {
    name: 'name',
} as const;

@Component({
    selector: 'app-character-metadata-input',
    imports: [CommonModule, ReactiveFormsModule],
    templateUrl: './character-metadata-input.component.html',
    styleUrl: './character-metadata-input.component.scss',
})
export class CharacterMetadataInputComponent {
    readonly minNameLength = CHARACTER_NAME_MIN_LENGTH;
    readonly maxNameLength = CHARACTER_NAME_MAX_LENGTH;
    readonly namePattern = CHARACTER_NAME_PATTERN;
    readonly formControls = FORM_CONTROLS;
    readonly errorMessages = ERROR_MESSAGES;
    readonly validationErrorType = ValidationErrorType;

    readonly errors = computed(() => this.errorsSignal());
    readonly isInvalid = computed(() => this.isInvalidSignal());
    readonly isNameDisabled = computed(() => this.characterBuilderService.isCharacterLocked());
    readonly isNameValid = computed(() => this.characterBuilderService.isNameValid());
    readonly nameLength = computed(() => this.nameLengthSignal());

    readonly form: FormGroup<NameForm>;

    private readonly characterBuilderService = inject(CharacterBuilderService);
    private readonly fb = inject(FormBuilder);
    private readonly destroyRef = inject(DestroyRef);

    private readonly errorsSignal: WritableSignal<CharacterInputValidationError[]> = signal([]);
    private readonly isInvalidSignal: WritableSignal<boolean> = signal(false);
    private readonly nameLengthSignal: WritableSignal<number> = signal(0);

    constructor() {
        this.form = this.initializeForm();
        this.setupFormSubscriptions();
        this.setupFormLocking();
        this.updateNameLength();
    }

    isFormControlInvalid(): boolean {
        const nameControl = this.form.get(this.formControls.name);
        const isInvalid = !!nameControl?.invalid && (!!nameControl?.touched || !!nameControl?.dirty);
        this.isInvalidSignal.set(isInvalid);
        return isInvalid;
    }

    getNameErrors(): CharacterInputValidationError[] {
        const nameControl = this.form.get(this.formControls.name);
        if (!nameControl?.errors) {
            this.errorsSignal.set([]);
            return [];
        }

        const errors: CharacterInputValidationError[] = [];
        this.collectValidationErrors(nameControl, errors);
        this.errorsSignal.set(errors);
        return errors;
    }

    private collectValidationErrors(control: AbstractControl<string>, errors: CharacterInputValidationError[]): void {
        if (!control.errors) return;

        const controlErrors = control.errors;

        if (control.value?.includes(' ')) {
            errors.push({
                type: ValidationErrorType.ContainsSpace,
                message: ERROR_MESSAGES[ValidationErrorType.ContainsSpace],
            });
            return;
        }

        Object.values(ValidationErrorType).forEach((errorType) => {
            if (errorType in controlErrors) {
                errors.push({
                    type: errorType,
                    message: ERROR_MESSAGES[errorType],
                });
            }
        });
    }

    private noSpacesValidator(control: AbstractControl): ValidationErrors | null {
        if (!control.value) return null;
        return control.value.includes(' ') ? { [ValidationErrorType.ContainsSpace]: true } : null;
    }

    private initializeForm(): FormGroup<NameForm> {
        const currentName = this.characterBuilderService.name();
        this.nameLengthSignal.set(currentName?.length || 0);

        return this.fb.group({
            [this.formControls.name]: new FormControl(currentName, {
                validators: [
                    Validators.required,
                    Validators.minLength(this.minNameLength),
                    Validators.maxLength(this.maxNameLength),
                    Validators.pattern(CHARACTER_NAME_PATTERN),
                    Validators.pattern(NO_SPACES_PATTERN),
                    this.noSpacesValidator.bind(this),
                ],
                nonNullable: true,
                updateOn: 'change',
            }),
        }) as FormGroup<NameForm>;
    }

    private setupFormSubscriptions(): void {
        const nameControl = this.form.get(this.formControls.name);

        if (!nameControl) {
            throw new Error('Form control not properly initialized');
        }

        nameControl.valueChanges.pipe(takeUntilDestroyed(this.destroyRef)).subscribe((value) => {
            nameControl.markAsDirty();
            nameControl.markAsTouched();

            this.characterBuilderService.updateName(value);
            this.updateNameLength();
            this.isFormControlInvalid();
            this.getNameErrors();
        });
    }

    private updateNameLength(): void {
        const nameControl = this.form.get(this.formControls.name);
        const length = nameControl?.value?.length || 0;
        this.nameLengthSignal.set(length);
    }

    private setupFormLocking(): void {
        effect(() => {
            const isLocked = this.characterBuilderService.isCharacterLocked();
            if (isLocked) {
                this.form.disable();
            } else {
                this.form.enable();
            }
        });
    }
}
