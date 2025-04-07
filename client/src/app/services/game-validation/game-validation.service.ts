import { DestroyRef, effect, inject, Injectable, Injector, signal, Signal, WritableSignal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { METADATA_VALIDATION_MESSAGES, VALIDATION_MESSAGES } from '@app/constants/game-validation-messages.constants';
import { BoardValidationState, GameMetadataValidation } from '@app/interfaces/game.interface';
import { ValidationResult } from '@app/interfaces/validation.interface';
import { EditionBoardService } from '@app/services/edition-board/edition-board.service';
import { GameMetadataService } from '@app/services/game-metadata/game-metadata.service';
import { combineLatest } from 'rxjs';

export interface ValidationItem {
    name: string;
    isValid: boolean;
    message: string;
    icon: string;
}

export const VALIDATION_ITEMS_CONFIG = {
    spawnPoints: {
        name: 'Points de réapparition',
        icon: 'pin_drop',
        getMessage: () => VALIDATION_MESSAGES.spawnPointRequirements,
    },
    minimumItems: {
        name: "Nombre minimum d'objets",
        icon: 'inventory_2',
        getMessage: () => VALIDATION_MESSAGES.minimumItemsRequirements,
    },
    doors: {
        name: 'Portes',
        icon: 'door_front',
        getMessage: () => VALIDATION_MESSAGES.doorRequirements,
    },
    surface: {
        name: 'Surface',
        icon: 'grid_on',
        getMessage: () => VALIDATION_MESSAGES.surfaceRequirements,
    },
    accessibility: {
        name: 'Accessibilité',
        icon: 'accessibility',
        getMessage: () => VALIDATION_MESSAGES.accessibility,
    },
    gameName: {
        name: 'Nom du jeu',
        icon: 'title',
        getMessage: (errors: string[]) => errors.join(', '),
    },
    gameDescription: {
        name: 'Description du jeu',
        icon: 'description',
        getMessage: (errors: string[]) => errors.join(', '),
    },
    boardInit: {
        name: 'Initialisation du plateau',
        icon: 'error_outline',
        getMessage: () => VALIDATION_MESSAGES.boardNotInitialized,
    },
};

@Injectable({
    providedIn: 'root',
})
export class GameValidationService {
    private readonly currentValidationSignal: WritableSignal<ValidationResult | null>;
    private readonly currentValidationItemsSignal: WritableSignal<ValidationItem[]>;
    private readonly boardService = inject(EditionBoardService);
    private readonly metadataService = inject(GameMetadataService);
    private readonly destroyRef = inject(DestroyRef);
    private readonly injector = inject(Injector);

    constructor() {
        this.currentValidationSignal = signal<ValidationResult | null>(null);
        this.currentValidationItemsSignal = signal<ValidationItem[]>([]);
    }

    get currentValidation(): Signal<ValidationResult | null> {
        return this.currentValidationSignal.asReadonly();
    }

    get validationItems(): Signal<ValidationItem[]> {
        return this.currentValidationItemsSignal.asReadonly();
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
                this.updateValidationItems(validationState, validation);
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
        this.validateSpawnPoints(validationState, errors);
        this.validateMinimumItems(validationState, errors);
        this.validateDoors(validationState, errors);
        this.validateSurface(validationState, errors);
        this.validateAccessibility(validationState, errors);
        return errors;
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
            errors.push(...metadataValidation.name.errors.map((error: string) => `${METADATA_VALIDATION_MESSAGES.namePrefix}${error}`));
        }
        if (!metadataValidation.description.valid) {
            errors.push(...metadataValidation.description.errors.map((error: string) => `${METADATA_VALIDATION_MESSAGES.descriptionPrefix}${error}`));
        }
        return errors;
    }

    private handleInvalidBoardState(): void {
        this.currentValidationSignal.set({
            isValid: false,
            errors: [VALIDATION_MESSAGES.boardNotInitialized],
        });

        this.currentValidationItemsSignal.set([
            {
                name: VALIDATION_ITEMS_CONFIG.boardInit.name,
                isValid: false,
                message: VALIDATION_ITEMS_CONFIG.boardInit.getMessage(),
                icon: VALIDATION_ITEMS_CONFIG.boardInit.icon,
            },
        ]);
    }

    private updateValidationState(errors: string[]): void {
        this.currentValidationSignal.set({
            isValid: errors.length === 0,
            errors,
        });
    }

    private updateValidationItems(validationState: BoardValidationState, metadataValidation: GameMetadataValidation): void {
        const items: ValidationItem[] = [
            {
                name: VALIDATION_ITEMS_CONFIG.spawnPoints.name,
                isValid: validationState.spawnPointRequirements,
                message: VALIDATION_ITEMS_CONFIG.spawnPoints.getMessage(),
                icon: VALIDATION_ITEMS_CONFIG.spawnPoints.icon,
            },
            {
                name: VALIDATION_ITEMS_CONFIG.minimumItems.name,
                isValid: validationState.minimumItemsRequirements,
                message: VALIDATION_ITEMS_CONFIG.minimumItems.getMessage(),
                icon: VALIDATION_ITEMS_CONFIG.minimumItems.icon,
            },
            {
                name: VALIDATION_ITEMS_CONFIG.doors.name,
                isValid: validationState.doorRequirements,
                message: VALIDATION_ITEMS_CONFIG.doors.getMessage(),
                icon: VALIDATION_ITEMS_CONFIG.doors.icon,
            },
            {
                name: VALIDATION_ITEMS_CONFIG.surface.name,
                isValid: validationState.surfaceRequirements,
                message: VALIDATION_ITEMS_CONFIG.surface.getMessage(),
                icon: VALIDATION_ITEMS_CONFIG.surface.icon,
            },
            {
                name: VALIDATION_ITEMS_CONFIG.accessibility.name,
                isValid: validationState.accessibility,
                message: VALIDATION_ITEMS_CONFIG.accessibility.getMessage(),
                icon: VALIDATION_ITEMS_CONFIG.accessibility.icon,
            },
            {
                name: VALIDATION_ITEMS_CONFIG.gameName.name,
                isValid: metadataValidation.name.valid,
                message: metadataValidation.name.valid ? '' : VALIDATION_ITEMS_CONFIG.gameName.getMessage(metadataValidation.name.errors),
                icon: VALIDATION_ITEMS_CONFIG.gameName.icon,
            },
            {
                name: VALIDATION_ITEMS_CONFIG.gameDescription.name,
                isValid: metadataValidation.description.valid,
                message: metadataValidation.description.valid
                    ? ''
                    : VALIDATION_ITEMS_CONFIG.gameDescription.getMessage(metadataValidation.description.errors),
                icon: VALIDATION_ITEMS_CONFIG.gameDescription.icon,
            },
        ];

        this.currentValidationItemsSignal.set(items);
    }
}
