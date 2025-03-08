import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, signal } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { GameMetadataService } from '@app/services/editor/metadata/game-metadata.service';
import { GAME_METADATA } from '@app/shared/constants/game-edition/metadata.constants';
import { GameMetadata, GameMetadataValidation } from '@app/shared/interfaces/game-edition/game-metadata.interface';
import { Observable, Subject, takeUntil } from 'rxjs';

const NAME_CONTROL = 'name';
const DESCRIPTION_CONTROL = 'description';
const FORM_INIT_ERROR = "Les contrôles du formulaire n'ont pas été correctement initialisés.";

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

    readonly nameLength = computed(() => this.form?.get(NAME_CONTROL)?.value?.length || 0);
    readonly descriptionLength = computed(() => this.form?.get(DESCRIPTION_CONTROL)?.value?.length || 0);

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
        }
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    private initializeForm(): void {
        try {
            const currentMetadata = this.metadataService.getCurrentMetadata();

            this.form = this.fb.group({
                [NAME_CONTROL]: this.createNameControl(currentMetadata.name),
                [DESCRIPTION_CONTROL]: this.createDescriptionControl(currentMetadata.description),
            });
        } catch (error) {
            this.formError.set(FORM_INIT_ERROR);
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
        const nameControl = this.form.get(NAME_CONTROL);
        const descriptionControl = this.form.get(DESCRIPTION_CONTROL);

        if (!nameControl || !descriptionControl) {
            this.formError.set(FORM_INIT_ERROR);
            return;
        }

        nameControl.valueChanges.pipe(takeUntil(this.destroy$)).subscribe((value) => this.metadataService.updateName(value));

        descriptionControl.valueChanges.pipe(takeUntil(this.destroy$)).subscribe((value) => this.metadataService.updateDescription(value));
    }

    private setupMetadataSubscription(): void {
        this.metadataService
            .getMetadata()
            .pipe(takeUntil(this.destroy$))
            .subscribe((metadata) => {
                this.form.patchValue(metadata, { emitEvent: false });
            });
    }
}
