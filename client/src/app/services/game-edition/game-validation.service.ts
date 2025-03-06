import { DestroyRef, effect, inject, Injectable, Injector, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { VALIDATION_MESSAGES } from '@app/shared/constants/assets/labels.constants';
import { BoardValidationState } from '@app/shared/interfaces/board/board.interface';
import { GameMetadataValidation } from '@app/shared/interfaces/game-edition/game-metadata.interface';
import { ValidationResult } from '@app/shared/interfaces/game-edition/validation.interface';
import { combineLatest } from 'rxjs';
import { EditionBoardService } from './edition-board.service';
import { GameMetadataService } from './game-metadata.service';

@Injectable({
    providedIn: 'root',
})
export class GameValidationService {
    readonly currentValidation = signal<ValidationResult | null>(null);

    private readonly boardService = inject(EditionBoardService);
    private readonly metadataService = inject(GameMetadataService);
    private readonly destroyRef = inject(DestroyRef);
    private readonly injector = inject(Injector);

    validate(): void {
        effect(
            () => {
                const validationState = this.boardService.validationState();

                if (!validationState) {
                    this.handleInvalidBoardState();
                    return;
                }

                combineLatest([this.metadataService.isValid(), this.metadataService.getValidation()])
                    .pipe(takeUntilDestroyed(this.destroyRef))
                    .subscribe(([isMetadataValid, metadataValidation]) => {
                        const errors = this.collectBoardErrors(validationState);

                        if (!isMetadataValid) {
                            errors.push(...this.collectMetadataErrors(metadataValidation));
                        }

                        this.updateValidationState(errors);
                    });
            },
            { injector: this.injector },
        );
    }

    private collectBoardErrors(validationState: BoardValidationState): string[] {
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
        return errors;
    }

    private collectMetadataErrors(metadataValidation: GameMetadataValidation): string[] {
        const errors: string[] = [];
        if (!metadataValidation.name.valid) {
            errors.push(...metadataValidation.name.errors.map((error: string) => `Nom du jeu : ${error}`));
        }
        if (!metadataValidation.description.valid) {
            errors.push(...metadataValidation.description.errors.map((error: string) => `Description du jeu : ${error}`));
        }
        return errors;
    }

    private handleInvalidBoardState(): void {
        this.currentValidation.set({
            isValid: false,
            errors: [VALIDATION_MESSAGES.boardNotInitialized],
        });
    }

    private updateValidationState(errors: string[]): void {
        this.currentValidation.set({
            isValid: errors.length === 0,
            errors,
        });
    }
}
