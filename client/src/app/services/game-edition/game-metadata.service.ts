import { Injectable } from '@angular/core';
import { GAME_METADATA } from '@app/shared/constants/game-edition/metadata.constants';
import { GameMetadata, GameMetadataValidation } from '@app/shared/interfaces/game-edition/game-metadata.interface';
import { BehaviorSubject, Observable } from 'rxjs';
import { map } from 'rxjs/operators';

@Injectable({
    providedIn: 'root',
})
export class GameMetadataService {
    private readonly metadata = new BehaviorSubject<GameMetadata>({
        name: '',
        description: '',
    });

    private readonly validation = new BehaviorSubject<GameMetadataValidation>({
        name: { valid: false, errors: [] },
        description: { valid: false, errors: [] },
    });

    initialize(initialMetadata?: Partial<GameMetadata>): void {
        this.reset();

        if (initialMetadata?.name) {
            this.updateName(initialMetadata.name);
        }

        if (initialMetadata?.description) {
            this.updateDescription(initialMetadata.description);
        }
    }

    reset(): void {
        this.metadata.next({
            name: '',
            description: '',
        });

        this.validation.next({
            name: { valid: false, errors: [] },
            description: { valid: false, errors: [] },
        });
    }

    getMetadata(): Observable<GameMetadata> {
        return this.metadata.asObservable();
    }

    getCurrentMetadata(): GameMetadata {
        return this.metadata.value;
    }

    getValidation(): Observable<GameMetadataValidation> {
        return this.validation.asObservable();
    }

    isValid(): Observable<boolean> {
        return this.validation.pipe(map((v) => v.name.valid && v.description.valid));
    }

    updateName(name: string): void {
        const errors: string[] = [];
        const trimmedName = name.trim();

        if (trimmedName.length < GAME_METADATA.name.minLength) {
            errors.push(GAME_METADATA.name.validation.minLengthError);
        }
        if (name.length > GAME_METADATA.name.maxLength) {
            errors.push(GAME_METADATA.name.validation.maxLengthError);
        }
        if (!GAME_METADATA.name.pattern.test(name)) {
            errors.push(GAME_METADATA.name.validation.invalidCharsError);
        }
        if (trimmedName.length === 0) {
            errors.push(GAME_METADATA.name.validation.whitespaceError);
        }

        const currentValidation = this.validation.value;

        this.validation.next({
            ...currentValidation,
            name: { valid: errors.length === 0, errors },
        });

        const currentMetadata = this.metadata.value;
        this.metadata.next({ ...currentMetadata, name });
    }

    updateDescription(description: string): void {
        const errors: string[] = [];
        const trimmedDescription = description.trim();
        if (trimmedDescription.length < GAME_METADATA.description.minLength) {
            errors.push(GAME_METADATA.description.validation.minLengthError);
        }
        if (description.length > GAME_METADATA.description.maxLength) {
            errors.push(GAME_METADATA.description.validation.maxLengthError);
        }
        if (trimmedDescription.length === 0) {
            errors.push(GAME_METADATA.description.validation.whitespaceError);
        }

        const currentValidation = this.validation.value;
        this.validation.next({
            ...currentValidation,
            description: { valid: errors.length === 0, errors },
        });

        const currentMetadata = this.metadata.value;
        this.metadata.next({ ...currentMetadata, description });
    }
}
