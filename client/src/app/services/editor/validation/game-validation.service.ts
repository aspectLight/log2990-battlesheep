import { DestroyRef, effect, inject, Injectable, Injector, signal, Signal, WritableSignal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { EditionBoardService } from '@app/services/editor/core/edition-board.service';
import { GameMetadataService } from '@app/services/editor/metadata/game-metadata.service';
import { VALIDATION_MESSAGES } from '@app/shared/constants/assets/labels.constants';
import { BoardValidationState } from '@app/shared/interfaces/board/board.interface';
import { GameMetadataValidation } from '@app/shared/interfaces/game-edition/game-metadata.interface';
import { ValidationResult } from '@app/shared/interfaces/game-edition/validation.interface';
import { combineLatest } from 'rxjs';

@Injectable({
    providedIn: 'root',
})
export class GameValidationService {
    private readonly currentValidationSignal: WritableSignal<ValidationResult | null>;
    private readonly boardService = inject(EditionBoardService);
    private readonly metadataService = inject(GameMetadataService);
    private readonly destroyRef = inject(DestroyRef);
    private readonly injector = inject(Injector);

    constructor() {
        this.currentValidationSignal = signal<ValidationResult | null>(null);
    }

    get currentValidation(): Signal<ValidationResult | null> {
        return this.currentValidationSignal.asReadonly();
    }

    setValidation(validation: ValidationResult): void {
        this.currentValidationSignal.set(validation);
    }

    validate(): void {
        effect(() => this.performValidation(), { injector: this.injector });
    }

    private performValidation(): void {
        const validationState = this.boardService.validationState();
        if (!validationState) {
            this.handleInvalidBoardState();
            return;
        }
        this.validateWithMetadata(validationState);
    }

    private validateWithMetadata(validationState: BoardValidationState): void {
        this.subscribeToMetadataValidation()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(({ isValid, validation }) => {
                const errors = this.collectAllErrors(validationState, isValid, validation);
                this.updateValidationState(errors);
            });
    }

    private subscribeToMetadataValidation() {
        return combineLatest({
            isValid: this.metadataService.isValid(),
            validation: this.metadataService.getValidation(),
        });
    }

    private collectAllErrors(validationState: BoardValidationState, isMetadataValid: boolean, metadataValidation: GameMetadataValidation): string[] {
        const errors = this.collectBoardErrors(validationState);
        if (!isMetadataValid) {
            errors.push(...this.collectMetadataErrors(metadataValidation));
        }
        return errors;
    }

    private collectBoardErrors(validationState: BoardValidationState): string[] {
        const errors: string[] = [];
        this.validateFlagRequirement(validationState, errors);
        this.validateSpawnPoints(validationState, errors);
        this.validateMinimumItems(validationState, errors);
        this.validateDoors(validationState, errors);
        this.validateSurface(validationState, errors);
        this.validateAccessibility(validationState, errors);
        return errors;
    }

    private validateFlagRequirement(validationState: BoardValidationState, errors: string[]): void {
        if (!validationState.flagRequirement) {
            errors.push(VALIDATION_MESSAGES.flagRequirement);
        }
    }

    private validateSpawnPoints(validationState: BoardValidationState, errors: string[]): void {
        if (!validationState.spawnPointRequirements) {
            errors.push(VALIDATION_MESSAGES.spawnPointRequirements);
        }
    }

    private validateMinimumItems(validationState: BoardValidationState, errors: string[]): void {
        if (!validationState.minimumItemsRequirements) {
            errors.push(VALIDATION_MESSAGES.minimumItemsRequirements);
        }
    }

    private validateDoors(validationState: BoardValidationState, errors: string[]): void {
        if (!validationState.doorRequirements) {
            errors.push(VALIDATION_MESSAGES.doorRequirements);
        }
    }

    private validateSurface(validationState: BoardValidationState, errors: string[]): void {
        if (!validationState.surfaceRequirements) {
            errors.push(VALIDATION_MESSAGES.surfaceRequirements);
        }
    }

    private validateAccessibility(validationState: BoardValidationState, errors: string[]): void {
        if (!validationState.accessibility) {
            errors.push(VALIDATION_MESSAGES.accessibility);
        }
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
        this.currentValidationSignal.set({
            isValid: false,
            errors: [VALIDATION_MESSAGES.boardNotInitialized],
        });
    }

    private updateValidationState(errors: string[]): void {
        this.currentValidationSignal.set({
            isValid: errors.length === 0,
            errors,
        });
    }
}
