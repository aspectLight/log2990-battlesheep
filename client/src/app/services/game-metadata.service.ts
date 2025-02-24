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

    getMetadata(): Observable<GameMetadata> {
        return this.metadata.asObservable();
    }

    getValidation(): Observable<GameMetadataValidation> {
        return this.validation.asObservable();
    }

    isValid(): Observable<boolean> {
        return this.validation.pipe(map((v) => v.name.valid && v.description.valid));
    }

    updateName(name: string): void {
        const errors: string[] = [];
        if (name.length < gameMetadata.name.minLength) {
            errors.push(gameMetadata.name.validation.minLengthError(gameMetadata.name.minLength));
        }
        if (name.length > gameMetadata.name.maxLength) {
            errors.push(gameMetadata.name.validation.maxLengthError(gameMetadata.name.maxLength));
        }
        if (!gameMetadata.name.pattern.test(name)) {
            errors.push(gameMetadata.name.validation.invalidCharsError);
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
        if (description.length < gameMetadata.description.minLength) {
            errors.push(gameMetadata.description.validation.minLengthError(gameMetadata.description.minLength));
        }
        if (description.length > gameMetadata.description.maxLength) {
            errors.push(gameMetadata.description.validation.maxLengthError(gameMetadata.description.maxLength));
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
