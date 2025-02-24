import { Injectable } from '@angular/core';
import { gameMetadata } from '@app/shared/constants/game-metadata.constants';
import { GameMetadata, GameMetadataValidation } from '@app/shared/interfaces/game-metadata.interface';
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
        if (initialMetadata?.name) {
            this.updateName(initialMetadata.name);
        }
        if (initialMetadata?.description) {
            this.updateDescription(initialMetadata.description);
        }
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
        if (trimmedName.length < gameMetadata.name.minLength) {
            errors.push(gameMetadata.name.validation.minLengthError);
        }
        if (name.length > gameMetadata.name.maxLength) {
            errors.push(gameMetadata.name.validation.maxLengthError);
        }
        if (!gameMetadata.name.pattern.test(name)) {
            errors.push(gameMetadata.name.validation.invalidCharsError);
        }
        if (trimmedName.length === 0) {
            errors.push(gameMetadata.name.validation.whitespaceError);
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
        if (trimmedDescription.length < gameMetadata.description.minLength) {
            errors.push(gameMetadata.description.validation.minLengthError);
        }
        if (description.length > gameMetadata.description.maxLength) {
            errors.push(gameMetadata.description.validation.maxLengthError);
        }
        if (trimmedDescription.length === 0) {
            errors.push(gameMetadata.description.validation.whitespaceError);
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
