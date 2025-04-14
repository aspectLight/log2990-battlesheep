import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { GAME_EDITOR_FORM_CONTROLS, GAME_EDITOR_FORM_ERRORS, GAME_METADATA } from '@app/constants/game-validation-messages.constants';
import { GameMetadata, GameMetadataValidation } from '@app/interfaces/game/game-config.interface';
import { GameMetadataService } from '@app/services/game-metadata/game-metadata.service';
import { Observable, Subject, takeUntil } from 'rxjs';
import { map, startWith } from 'rxjs/operators';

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

    readonly nameLength = signal<number>(0);
    readonly descriptionLength = signal<number>(0);

    isNameInvalid$: Observable<boolean>;
    isDescriptionInvalid$: Observable<boolean>;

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

        this.isNameInvalid$ = this.validation$.pipe(
            map((v) => v.name?.valid === false),
            startWith(false),
            takeUntil(this.destroy$),
        );

        this.isDescriptionInvalid$ = this.validation$.pipe(
            map((v) => v.description?.valid === false),
            startWith(false),
            takeUntil(this.destroy$),
        );
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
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
            this.nameLength.set(value.length);
        });

        descriptionControl.valueChanges.pipe(takeUntil(this.destroy$)).subscribe((value) => {
            this.metadataService.updateDescription(value);
            this.descriptionLength.set(value.length);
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

        this.nameLength.set(nameValue.length);
        this.descriptionLength.set(descriptionValue.length);
    }
}
