import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, effect } from '@angular/core';
import { AbstractControl, FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { CharacterBuilderService } from '@app/services/character/character-builder.service';
import { CharacterInputValidationError } from '@app/shared/interfaces/common/validation-error.interface';
import {
    CHARACTER_NAME_INVALID_CHARS_ERROR,
    CHARACTER_NAME_MAX_LENGTH,
    CHARACTER_NAME_MAX_LENGTH_ERROR,
    CHARACTER_NAME_MIN_LENGTH,
    CHARACTER_NAME_MIN_LENGTH_ERROR,
    CHARACTER_NAME_PATTERN,
} from '@shared/constants/validation/character-name.constants';
import { Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-character-metadata-input',
    imports: [CommonModule, ReactiveFormsModule],
    templateUrl: './character-metadata-input.component.html',
    styleUrl: './character-metadata-input.component.scss',
})
export class CharacterMetadataInputComponent implements OnInit, OnDestroy {
    form!: FormGroup<{ name: FormControl<string> }>;

    readonly minNameLength = CHARACTER_NAME_MIN_LENGTH;
    readonly maxNameLength = CHARACTER_NAME_MAX_LENGTH;
    readonly namePattern = CHARACTER_NAME_PATTERN;

    readonly isNameDisabled = this.characterBuilderService.isCharacterLocked;
    readonly isNameValid = this.characterBuilderService.isNameValid;

    readonly formControls = {
        name: 'name',
    } as const;

    private readonly destroy$ = new Subject<void>();

    constructor(
        private readonly characterBuilderService: CharacterBuilderService,
        private readonly fb: FormBuilder,
    ) {
        effect(() => {
            const isLocked = this.characterBuilderService.isCharacterLocked();
            if (isLocked) {
                this.form.disable();
            } else {
                this.form.enable();
            }
        });
    }

    ngOnInit(): void {
        this.initializeForm();
        this.setupFormSubscriptions();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    isFormControlInvalid(): boolean {
        const nameControl = this.form.get(this.formControls.name);
        return !!nameControl?.invalid && (!!nameControl?.touched || !!nameControl?.dirty);
    }

    getNameErrors(): CharacterInputValidationError[] {
        const nameControl = this.form.get(this.formControls.name);
        if (!nameControl?.errors) {
            return [];
        }

        const errors: CharacterInputValidationError[] = [];
        this.addRequiredError(nameControl, errors);
        this.addMinLengthError(nameControl, errors);
        this.addMaxLengthError(nameControl, errors);
        this.addPatternError(nameControl, errors);

        return errors;
    }

    private addRequiredError(nameControl: AbstractControl<string>, errors: CharacterInputValidationError[]): void {
        if (nameControl.errors?.['required']) {
            errors.push({ type: 'required', message: 'Name is required' });
        }
    }

    private addMinLengthError(nameControl: AbstractControl<string>, errors: CharacterInputValidationError[]): void {
        if (nameControl.errors?.['minlength']) {
            errors.push({
                type: 'minlength',
                message: CHARACTER_NAME_MIN_LENGTH_ERROR,
            });
        }
    }

    private addMaxLengthError(nameControl: AbstractControl<string>, errors: CharacterInputValidationError[]): void {
        if (nameControl.errors?.['maxlength']) {
            errors.push({
                type: 'maxlength',
                message: CHARACTER_NAME_MAX_LENGTH_ERROR,
            });
        }
    }

    private addPatternError(nameControl: AbstractControl<string>, errors: CharacterInputValidationError[]): void {
        if (nameControl.errors?.['pattern']) {
            errors.push({
                type: 'pattern',
                message: CHARACTER_NAME_INVALID_CHARS_ERROR,
            });
        }
    }

    private initializeForm(): void {
        const currentName = this.characterBuilderService.name();

        this.form = this.fb.group({
            [this.formControls.name]: new FormControl(currentName, {
                validators: [
                    Validators.required,
                    Validators.minLength(this.minNameLength),
                    Validators.maxLength(this.maxNameLength),
                    Validators.pattern(this.namePattern),
                ],
                nonNullable: true,
            }),
        });
    }

    private setupFormSubscriptions(): void {
        const nameControl = this.form.get(this.formControls.name);

        if (!nameControl) {
            throw new Error('Form control not properly initialized');
        }

        nameControl.valueChanges.pipe(takeUntil(this.destroy$)).subscribe((value) => {
            this.characterBuilderService.updateName(value);
        });
    }
}
