import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormControl, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { GameMetadataService } from '@app/services/editor/metadata/game-metadata.service';
import { GAME_METADATA } from '@app/shared/constants/game-edition/metadata.constants';
import { GameMetadata, GameMetadataValidation } from '@app/shared/interfaces/game-edition/game-metadata.interface';
import { Observable, Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-game-metadata-form',
    imports: [CommonModule, ReactiveFormsModule],
    templateUrl: './game-metadata-form.component.html',
    styleUrl: './game-metadata-form.component.scss',
})
export class GameMetadataFormComponent implements OnInit, OnDestroy {
    form!: FormGroup<{ [K in keyof GameMetadata]: FormControl<GameMetadata[K]> }>;
    validation$: Observable<GameMetadataValidation>;

    readonly nameMaxLength = GAME_METADATA.name.maxLength;
    readonly descriptionMaxLength = GAME_METADATA.description.maxLength;

    private readonly formControls = {
        name: 'name',
        description: 'description',
    } as const;

    private readonly destroy$ = new Subject<void>();

    constructor(
        private readonly metadataService: GameMetadataService,
        private readonly fb: FormBuilder,
    ) {
        this.validation$ = this.metadataService.getValidation();
    }

    ngOnInit(): void {
        this.initializeForm();
        this.setupFormSubscriptions();
        this.setupMetadataSubscription();
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    private initializeForm(): void {
        const currentMetadata = this.metadataService.getCurrentMetadata();
        this.form = this.fb.group({
            [this.formControls.name]: new FormControl(currentMetadata.name, {
                validators: [
                    Validators.required,
                    Validators.minLength(GAME_METADATA.name.minLength),
                    Validators.maxLength(GAME_METADATA.name.maxLength),
                    Validators.pattern(GAME_METADATA.name.pattern),
                ],
                nonNullable: true,
            }),
            [this.formControls.description]: new FormControl(currentMetadata.description, {
                validators: [
                    Validators.required,
                    Validators.minLength(GAME_METADATA.description.minLength),
                    Validators.maxLength(GAME_METADATA.description.maxLength),
                ],
                nonNullable: true,
            }),
        });
    }

    private setupFormSubscriptions(): void {
        const nameControl = this.form.get(this.formControls.name);
        const descriptionControl = this.form.get(this.formControls.description);

        if (!nameControl || !descriptionControl) {
            throw new Error('Form controls not properly initialized');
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
