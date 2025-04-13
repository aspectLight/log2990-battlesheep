/* 
import { WritableSignal, signal } from '@angular/core';
import { TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
import { GAME_METADATA, METADATA_VALIDATION_MESSAGES, VALIDATION_MESSAGES } from '@app/constants/game-validation-messages.constants';

import { ValidationItem, ValidationResult } from '@app/interfaces/core/validation.interface';
import { BoardValidationState } from '@app/interfaces/game/board.interface';
import { GameMetadataValidation } from '@app/interfaces/game/game-config.interface';
import { EditionBoardService } from '@app/services/edition-board/edition-board.service';
import { GameMetadataService } from '@app/services/game-metadata/game-metadata.service';
import { of } from 'rxjs';
import { GameValidationService } from './game-validation.service';

fdescribe('GameValidationService', () => {
    let service: GameValidationService;
    let boardServiceSpy: jasmine.SpyObj<EditionBoardService>;
    let metadataServiceSpy: jasmine.SpyObj<GameMetadataService>;
    let validationStateSignal: WritableSignal<BoardValidationState | null>;

    const mockValidBoardState: BoardValidationState = {
        spawnPointRequirements: true,
        minimumItemsRequirements: true,
        doorRequirements: true,
        surfaceRequirements: true,
        accessibility: true,
    };

    const mockValidMetadataValidation: GameMetadataValidation = {
        name: { valid: true, errors: [] },
        description: { valid: true, errors: [] },
    };

    const mockValidMetadata = {
        name: 'Valid Name',
        description: 'Valid Desc',
    };

    beforeEach(() => {
        validationStateSignal = signal<BoardValidationState | null>(null);
        boardServiceSpy = jasmine.createSpyObj('EditionBoardService', [], {
            validationState: validationStateSignal,
        });
        metadataServiceSpy = jasmine.createSpyObj('GameMetadataService', ['isValid', 'getValidation', 'getCurrentMetadata']);

        // Default mock setup for getCurrentMetadata
        metadataServiceSpy.getCurrentMetadata.and.returnValue(mockValidMetadata);

        TestBed.configureTestingModule({
            providers: [
                GameValidationService,
                { provide: EditionBoardService, useValue: boardServiceSpy },
                { provide: GameMetadataService, useValue: metadataServiceSpy },
            ],
        });

        service = TestBed.inject(GameValidationService);
    });

    it('should be created', () => {
        expect(service).toBeTruthy();
    });

    // Tests for the getters and setValidation method
    describe('Getters and setters', () => {
        it('should correctly set and get validation result through setValidation method', () => {
            const validationResult: ValidationResult = {
                isValid: true,
                errors: [],
            };

            service.setValidation(validationResult);

            expect(service.currentValidation()).toEqual(validationResult);
        });

        it('should return null for currentValidation when no validation has been set', () => {
            expect(service.currentValidation()).toBeNull();
        });

        it('should return empty array for validationItems when no items have been set', () => {
            expect(service.validationItems()).toEqual([]);
        });

        it('should maintain validation items after validation', fakeAsync(() => {
            validationStateSignal.set(mockValidBoardState);
            metadataServiceSpy.isValid.and.returnValue(of(true));
            metadataServiceSpy.getValidation.and.returnValue(of(mockValidMetadataValidation));

            service.validate();
            tick(0);
            flush();

            const items = service.validationItems();
            expect(items.length).toBeGreaterThan(0);
            expect(items.every((item: ValidationItem) => item.isValid === true)).toBeTrue();
        }));
    });

    it('should handle null board state', fakeAsync(() => {
        metadataServiceSpy.isValid.and.returnValue(of(true));
        metadataServiceSpy.getValidation.and.returnValue(of(mockValidMetadataValidation));

        service.validate();
        tick(0);
        flush();

        expect(service.currentValidation()).toEqual({
            isValid: false,
            errors: [VALIDATION_MESSAGES.boardNotInitialized],
        });
    }));

    it('should validate with all valid states', fakeAsync(() => {
        validationStateSignal.set(mockValidBoardState);
        metadataServiceSpy.isValid.and.returnValue(of(true));
        metadataServiceSpy.getValidation.and.returnValue(of(mockValidMetadataValidation));

        service.validate();
        tick(0);
        flush();

        expect(service.currentValidation()).toEqual({
            isValid: true,
            errors: [],
        });
    }));

    // Add new tests for the refactored private methods
    describe('Private validation methods', () => {
        it('should correctly validate name', () => {
            // Type cast to access private methods
            const validationService = service as unknown as {
                isNameValid(name: string): boolean;
            };

            expect(validationService.isNameValid('Valid Name')).toBeTrue();
            expect(validationService.isNameValid('a'.repeat(GAME_METADATA.name.maxLength + 1))).toBeFalse();
            expect(validationService.isNameValid('@InvalidName!')).toBeFalse();
            expect(validationService.isNameValid(' ')).toBeFalse();
        });

        it('should correctly validate description', () => {
            // Type cast to access private methods
            const validationService = service as unknown as {
                isDescriptionValid(description: string): boolean;
            };

            expect(validationService.isDescriptionValid('Valid De')).toBeTrue();
            expect(validationService.isDescriptionValid('a'.repeat(GAME_METADATA.description.maxLength + 1))).toBeFalse();
            expect(validationService.isDescriptionValid(' ')).toBeFalse();
        });

        it('should collect correct name errors', () => {
            // Type cast to access private methods
            const validationService = service as unknown as {
                collectNameErrors(name: string): string[];
            };

            const tooShortName = '';
            const errors1 = validationService.collectNameErrors(tooShortName);
            expect(errors1).toContain(`${METADATA_VALIDATION_MESSAGES.namePrefix}${GAME_METADATA.name.validation.minLengthError}`);
            expect(errors1).toContain(`${METADATA_VALIDATION_MESSAGES.namePrefix}${GAME_METADATA.name.validation.whitespaceError}`);

            const tooLongName = 'a'.repeat(GAME_METADATA.name.maxLength + 1);
            const errors2 = validationService.collectNameErrors(tooLongName);
            expect(errors2).toContain(`${METADATA_VALIDATION_MESSAGES.namePrefix}${GAME_METADATA.name.validation.maxLengthError}`);

            const invalidCharsName = '@Invalid$Name!';
            const errors3 = validationService.collectNameErrors(invalidCharsName);
            expect(errors3).toContain(`${METADATA_VALIDATION_MESSAGES.namePrefix}${GAME_METADATA.name.validation.invalidCharsError}`);
        });

        it('should collect correct description errors', () => {
            // Type cast to access private methods
            const validationService = service as unknown as {
                collectDescriptionErrors(description: string): string[];
            };

            const tooShortDescription = '';
            const errors1 = validationService.collectDescriptionErrors(tooShortDescription);
            expect(errors1).toContain(`${METADATA_VALIDATION_MESSAGES.descriptionPrefix}${GAME_METADATA.description.validation.minLengthError}`);
            expect(errors1).toContain(`${METADATA_VALIDATION_MESSAGES.descriptionPrefix}${GAME_METADATA.description.validation.whitespaceError}`);

            const tooLongDescription = 'a'.repeat(GAME_METADATA.description.maxLength + 1);
            const errors2 = validationService.collectDescriptionErrors(tooLongDescription);
            expect(errors2).toContain(`${METADATA_VALIDATION_MESSAGES.descriptionPrefix}${GAME_METADATA.description.validation.maxLengthError}`);
        });

        it('should correctly combine board and metadata errors', () => {
            // Type cast to access private methods
            const validationService = service as unknown as {
                collectMetadataValidationErrors(isMetadataValid: boolean, metadataValidation: GameMetadataValidation): string[];
            };

            // Test with valid metadata but invalid metadata validation (external validation)
            const metadataValidation: GameMetadataValidation = {
                name: { valid: false, errors: ['Custom error'] },
                description: { valid: true, errors: [] },
            };

            const errors = validationService.collectMetadataValidationErrors(false, metadataValidation);
            expect(errors).toContain(`${METADATA_VALIDATION_MESSAGES.namePrefix}Custom error`);
        });
    });

    it('should collect all possible board errors', fakeAsync(() => {
        const invalidBoardState: BoardValidationState = {
            ...mockValidBoardState,
            spawnPointRequirements: false,
            minimumItemsRequirements: false,
            doorRequirements: false,
            surfaceRequirements: false,
            accessibility: false,
        };

        validationStateSignal.set(invalidBoardState);
        metadataServiceSpy.isValid.and.returnValue(of(true));
        metadataServiceSpy.getValidation.and.returnValue(of(mockValidMetadataValidation));

        service.validate();
        tick(0);
        flush();

        expect(service.currentValidation()).toEqual({
            isValid: false,
            errors: [
                VALIDATION_MESSAGES.spawnPointRequirements,
                VALIDATION_MESSAGES.minimumItemsRequirements,
                VALIDATION_MESSAGES.doorRequirements,
                VALIDATION_MESSAGES.surfaceRequirements,
                VALIDATION_MESSAGES.accessibility,
            ],
        });
    }));

    it('should collect metadata errors when metadata validation fails', fakeAsync(() => {
        const invalidMetadataValidation: GameMetadataValidation = {
            name: { valid: false, errors: ['Name error 1', 'Name error 2'] },
            description: { valid: false, errors: ['Description error'] },
        };

        validationStateSignal.set(mockValidBoardState);
        metadataServiceSpy.isValid.and.returnValue(of(false));
        metadataServiceSpy.getValidation.and.returnValue(of(invalidMetadataValidation));

        service.validate();
        tick(0);
        flush();

        expect(service.currentValidation()).toEqual({
            isValid: false,
            errors: ['Nom du jeu : Name error 1', 'Nom du jeu : Name error 2', 'Description du jeu : Description error'],
        });
    }));

    it('should collect both board and metadata errors when both validations fail', fakeAsync(() => {
        const invalidBoardState: BoardValidationState = {
            ...mockValidBoardState,
            minimumItemsRequirements: false,
        };

        const invalidMetadataValidation: GameMetadataValidation = {
            name: { valid: false, errors: ['Name error'] },
            description: { valid: false, errors: ['Description error'] },
        };

        validationStateSignal.set(invalidBoardState);
        metadataServiceSpy.isValid.and.returnValue(of(false));
        metadataServiceSpy.getValidation.and.returnValue(of(invalidMetadataValidation));

        service.validate();
        tick(0);
        flush();

        expect(service.currentValidation()).toEqual({
            isValid: false,
            errors: [VALIDATION_MESSAGES.minimumItemsRequirements, 'Nom du jeu : Name error', 'Description du jeu : Description error'],
        });
    }));

    it('should handle empty metadata validation errors', fakeAsync(() => {
        const invalidMetadataValidation: GameMetadataValidation = {
            name: { valid: false, errors: [] },
            description: { valid: false, errors: [] },
        };

        validationStateSignal.set(mockValidBoardState);
        metadataServiceSpy.isValid.and.returnValue(of(false));
        metadataServiceSpy.getValidation.and.returnValue(of(invalidMetadataValidation));

        service.validate();
        tick(0);
        flush();

        expect(service.currentValidation()).toEqual({
            isValid: true,
            errors: [],
        });
    }));

    it('should handle partially valid metadata validation', fakeAsync(() => {
        const partiallyValidMetadataValidation: GameMetadataValidation = {
            name: { valid: false, errors: ['Name error'] },
            description: { valid: true, errors: [] },
        };

        validationStateSignal.set(mockValidBoardState);
        metadataServiceSpy.isValid.and.returnValue(of(false));
        metadataServiceSpy.getValidation.and.returnValue(of(partiallyValidMetadataValidation));

        service.validate();
        tick(0);
        flush();

        expect(service.currentValidation()).toEqual({
            isValid: false,
            errors: ['Nom du jeu : Name error'],
        });
    }));

    it('should handle all board validation states individually', fakeAsync(() => {
        const testCases = [
            { state: { ...mockValidBoardState, spawnPointRequirements: false }, error: VALIDATION_MESSAGES.spawnPointRequirements },
            { state: { ...mockValidBoardState, minimumItemsRequirements: false }, error: VALIDATION_MESSAGES.minimumItemsRequirements },
            { state: { ...mockValidBoardState, doorRequirements: false }, error: VALIDATION_MESSAGES.doorRequirements },
            { state: { ...mockValidBoardState, surfaceRequirements: false }, error: VALIDATION_MESSAGES.surfaceRequirements },
            { state: { ...mockValidBoardState, accessibility: false }, error: VALIDATION_MESSAGES.accessibility },
        ];

        for (const testCase of testCases) {
            validationStateSignal.set(testCase.state);
            metadataServiceSpy.isValid.and.returnValue(of(true));
            metadataServiceSpy.getValidation.and.returnValue(of(mockValidMetadataValidation));

            service.validate();
            tick(0);
            flush();

            const validation = service.currentValidation();
            expect(validation?.isValid).toBeFalse();
            expect(validation?.errors).toContain(testCase.error);
        }
    }));
});

*/
