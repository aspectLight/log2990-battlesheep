import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { GAME_EDITOR_FORM_CONTROLS, GAME_EDITOR_FORM_ERRORS, GAME_METADATA } from '@app/constants/game-validation-messages.constants';
import { GameMetadata, GameMetadataValidation } from '@app/interfaces/game.interface';
import { GameMetadataService } from '@app/services/game-metadata/game-metadata.service';
import { Observable, Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-editor-metadata-form',
    imports: [CommonModule, ReactiveFormsModule],
    templateUrl: './editor-metadata-form.component.html',
    styleUrl: './editor-metadata-form.component.scss',
})
export class EditorMetadataFormComponent implements OnInit, OnDestroy {
    form!: FormGroup<{ [K in keyof GameMetadata]: FormControl<GameMetadata[K]> }>;
    readonly validation$: Observable<GameMetadataValidation>;
    readonly formError = signal<string | null>(null);
    readonly hasError = computed(() => this.formError() !== null);

    readonly nameMaxLength = GAME_METADATA.name.maxLength;
    readonly descriptionMaxLength = GAME_METADATA.description.maxLength;

    // Character count signals
    readonly nameFieldLength = signal<number>(0);
    readonly descriptionFieldLength = signal<number>(0);

    private readonly destroy$ = new Subject<void>();

    constructor(
        private readonly metadataService: GameMetadataService,
        private readonly fb: FormBuilder,
    ) {
        this.validation$ = this.metadataService.getValidation();
    }

    ngOnInit(): void {
        this.initializeForm();
        if (!this.hasError()) {
            this.setupFormSubscriptions();
            this.setupMetadataSubscription();
            this.updateCharacterCounts();
        }
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    // Public methods to access the character counts for the template
    nameLength(): number {
        return this.nameFieldLength();
    }

    descriptionLength(): number {
        return this.descriptionFieldLength();
    }

    private initializeForm(): void {
        try {
            const currentMetadata = this.metadataService.getCurrentMetadata();

            this.form = this.fb.group({
                [GAME_EDITOR_FORM_CONTROLS.name]: this.createNameControl(currentMetadata.name),
                [GAME_EDITOR_FORM_CONTROLS.description]: this.createDescriptionControl(currentMetadata.description),
            });
        } catch (error) {
            this.formError.set(GAME_EDITOR_FORM_ERRORS.initError);
        }
    }

    private createNameControl(initialValue: string): FormControl<string> {
        return new FormControl(initialValue, {
            validators: [
                Validators.required,
                Validators.minLength(GAME_METADATA.name.minLength),
                Validators.maxLength(GAME_METADATA.name.maxLength),
                Validators.pattern(GAME_METADATA.name.pattern),
            ],
            nonNullable: true,
        });
    }

    private createDescriptionControl(initialValue: string): FormControl<string> {
        return new FormControl(initialValue, {
            validators: [
                Validators.required,
                Validators.minLength(GAME_METADATA.description.minLength),
                Validators.maxLength(GAME_METADATA.description.maxLength),
            ],
            nonNullable: true,
        });
    }

    private setupFormSubscriptions(): void {
        const nameControl = this.form.get(GAME_EDITOR_FORM_CONTROLS.name);
        const descriptionControl = this.form.get(GAME_EDITOR_FORM_CONTROLS.description);

        if (!nameControl || !descriptionControl) {
            this.formError.set(GAME_EDITOR_FORM_ERRORS.initError);
            return;
        }

        nameControl.valueChanges.pipe(takeUntil(this.destroy$)).subscribe((value) => {
            this.metadataService.updateName(value);
            this.nameFieldLength.set(value.length);
        });

        descriptionControl.valueChanges.pipe(takeUntil(this.destroy$)).subscribe((value) => {
            this.metadataService.updateDescription(value);
            this.descriptionFieldLength.set(value.length);
        });
    }

    private setupMetadataSubscription(): void {
        this.metadataService
            .getMetadata()
            .pipe(takeUntil(this.destroy$))
            .subscribe((metadata) => {
                this.form.patchValue(metadata, { emitEvent: false });
                this.updateCharacterCounts();
            });
    }

    private updateCharacterCounts(): void {
        const nameValue = this.form.get(GAME_EDITOR_FORM_CONTROLS.name)?.value || '';
        const descriptionValue = this.form.get(GAME_EDITOR_FORM_CONTROLS.description)?.value || '';

        this.nameFieldLength.set(nameValue.length);
        this.descriptionFieldLength.set(descriptionValue.length);
    }
}
