import { DestroyRef, Injectable, Injector, effect, inject, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { VALIDATION_MESSAGES } from '@app/shared/constants/assets/edition-page.constants';
import { ValidationResult } from '@app/shared/interfaces/validation.interface';
import { combineLatest } from 'rxjs';
import { EditionBoardService } from './edition-board.service';
import { GameMetadataService } from './game-metadata.service';

@Injectable({
    providedIn: 'root',
})
export class BoardValidationService {
    readonly currentValidation = signal<ValidationResult | null>(null);

    private readonly boardService = inject(EditionBoardService);
    private readonly metadataService = inject(GameMetadataService);
    private readonly destroyRef = inject(DestroyRef);
    private readonly injector = inject(Injector);

    validateBoard(): void {
        effect(
            () => {
                const validationState = this.boardService.validationState();

                if (!validationState) {
                    this.currentValidation.set({
                        isValid: false,
                        errors: [VALIDATION_MESSAGES.boardNotInitialized],
                    });
                    return;
                }

                combineLatest([this.metadataService.isValid(), this.metadataService.getValidation()])
                    .pipe(takeUntilDestroyed(this.destroyRef))
                    .subscribe(([isMetadataValid, metadataValidation]) => {
                        const errors: string[] = [];

                        if (!validationState.flagRequirement) {
                            errors.push(VALIDATION_MESSAGES.flagRequirement);
                        }
                        if (!validationState.spawnPointRequirements) {
                            errors.push(VALIDATION_MESSAGES.spawnPointRequirements);
                        }
                        if (!validationState.minimumItemsRequirements) {
                            errors.push(VALIDATION_MESSAGES.minimumItemsRequirements);
                        }
                        if (!validationState.doorRequirements) {
                            errors.push(VALIDATION_MESSAGES.doorRequirements);
                        }
                        if (!validationState.surfaceRequirements) {
                            errors.push(VALIDATION_MESSAGES.surfaceRequirements);
                        }
                        if (!validationState.accessibility) {
                            errors.push(VALIDATION_MESSAGES.accessibility);
                        }

                        if (!isMetadataValid) {
                            if (!metadataValidation.name.valid) {
                                errors.push(...metadataValidation.name.errors.map((error) => `Game Name: ${error}`));
                            }
                            if (!metadataValidation.description.valid) {
                                errors.push(...metadataValidation.description.errors.map((error) => `Game Description: ${error}`));
                            }
                        }

                        this.currentValidation.set({
                            isValid: errors.length === 0,
                            errors,
                        });
                    });
            },
            { injector: this.injector },
        );
    }
}
