import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { FormBuilder, FormGroup, ReactiveFormsModule, Validators } from '@angular/forms';
import { GameMetadataService } from '@app/services/game-metadata.service';
import { gameMetadata } from '@app/shared/constants/game-metadata.constants';
import { GameMetadataValidation } from '@app/shared/interfaces/game-metadata.interface';
import { Observable, Subject, takeUntil } from 'rxjs';

@Component({
    selector: 'app-game-metadata-form',
    standalone: true,
    imports: [CommonModule, ReactiveFormsModule],
    templateUrl: './game-metadata-form.component.html',
    styleUrl: './game-metadata-form.component.scss',
})
export class GameMetadataFormComponent implements OnInit, OnDestroy {
    form: FormGroup;
    validation$: Observable<GameMetadataValidation>;

    readonly nameMaxLength = gameMetadata.name.maxLength;
    readonly descriptionMaxLength = gameMetadata.description.maxLength;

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
    }

    ngOnDestroy(): void {
        this.destroy$.next();
        this.destroy$.complete();
    }

    private initializeForm(): void {
        const currentMetadata = this.metadataService.getCurrentMetadata();
        this.form = this.fb.group({
            name: [
                currentMetadata.name,
                [
                    Validators.required,
                    Validators.minLength(gameMetadata.name.minLength),
                    Validators.maxLength(gameMetadata.name.maxLength),
                    Validators.pattern(gameMetadata.name.pattern),
                ],
            ],
            description: [
                currentMetadata.description,
                [
                    Validators.required,
                    Validators.minLength(gameMetadata.description.minLength),
                    Validators.maxLength(gameMetadata.description.maxLength),
                ],
            ],
        });
    }

    private setupFormSubscriptions(): void {
        this.form
            .get('name')
            ?.valueChanges.pipe(takeUntil(this.destroy$))
            .subscribe((value) => {
                this.metadataService.updateName(value);
            });

        this.form
            .get('description')
            ?.valueChanges.pipe(takeUntil(this.destroy$))
            .subscribe((value) => {
                this.metadataService.updateDescription(value);
            });
    }
}
