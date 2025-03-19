import { CommonModule } from '@angular/common';
import { Component, DestroyRef, WritableSignal, computed, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { AbstractControl, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, ValidationErrors, Validators } from '@angular/forms';
import { CHARACTER_NAME_CONSTRAINTS, CHARACTER_NAME_MAX_LENGTH, CHARACTER_NAME_MIN_LENGTH } from '@app/constants/character-config.constants';
import { CHARACTER_NAME_ERRORS } from '@app/constants/character-ui.constants';
import { GAME_EDITOR_FORM_CONTROLS } from '@app/constants/game-validation-messages.constants';
import { ValidationErrorType } from '@app/enums/validation.enum';
import { NameForm } from '@app/interfaces/player.interface';
import { CharacterInputValidationError } from '@app/interfaces/validation.interface';
import { CharacterBuilderService } from '@app/services/character-builder/character-builder.service';

@Component({
    selector: 'app-character-metadata-input',
    imports: [CommonModule, ReactiveFormsModule],
    templateUrl: './character-metadata-input.component.html',
    styleUrl: './character-metadata-input.component.scss',
})
export class CharacterMetadataInputComponent {
    readonly minNameLength = CHARACTER_NAME_MIN_LENGTH;
    readonly maxNameLength = CHARACTER_NAME_MAX_LENGTH;
    readonly formControls = GAME_EDITOR_FORM_CONTROLS;
    readonly errorMessages = CHARACTER_NAME_ERRORS;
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

        this.checkForSpaceErrors(control, errors);
        this.collectStandardErrors(control, errors);
    }

    private checkForSpaceErrors(control: AbstractControl<string>, errors: CharacterInputValidationError[]): void {
        if (control.value?.includes(' ')) {
            errors.push({
                type: ValidationErrorType.ContainsSpace,
                message: CHARACTER_NAME_ERRORS[ValidationErrorType.ContainsSpace],
            });
        }
    }

    private collectStandardErrors(control: AbstractControl<string>, errors: CharacterInputValidationError[]): void {
        if (!control.errors) return;

        const controlErrors = control.errors;

        Object.values(ValidationErrorType).forEach((errorType) => {
            if (errorType in controlErrors) {
                errors.push({
                    type: errorType,
                    message: CHARACTER_NAME_ERRORS[errorType],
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
                    Validators.minLength(CHARACTER_NAME_CONSTRAINTS.minLength),
                    Validators.maxLength(CHARACTER_NAME_CONSTRAINTS.maxLength),
                    Validators.pattern(CHARACTER_NAME_CONSTRAINTS.pattern),
                    Validators.pattern(CHARACTER_NAME_CONSTRAINTS.noSpacesPattern),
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
        const length = nameControl?.value?.length ?? 0;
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
