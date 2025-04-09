// import { WritableSignal, signal } from '@angular/core';
// import { TestBed, fakeAsync, flush, tick } from '@angular/core/testing';
// import { VALIDATION_MESSAGES } from '@app/constants/game-validation-messages.constants';
// import { BoardValidationState, GameMetadataValidation } from '@app/interfaces/game.interface';
// import { of } from 'rxjs';
// import { EditionBoardService } from './edition-board.service';
// import { GameMetadataService } from './game-metadata.service';
// import { GameValidationService } from './game-validation.service';

// describe('GameValidationService', () => {
//     let service: GameValidationService;
//     let boardServiceSpy: jasmine.SpyObj<EditionBoardService>;
//     let metadataServiceSpy: jasmine.SpyObj<GameMetadataService>;
//     let validationStateSignal: WritableSignal<BoardValidationState | null>;

//     const mockValidBoardState: BoardValidationState = {
//         flagRequirement: true,
//         spawnPointRequirements: true,
//         minimumItemsRequirements: true,
//         doorRequirements: true,
//         surfaceRequirements: true,
//         accessibility: true,
//     };

//     const mockValidMetadataValidation: GameMetadataValidation = {
//         name: { valid: true, errors: [] },
//         description: { valid: true, errors: [] },
//     };

//     beforeEach(() => {
//         validationStateSignal = signal<BoardValidationState | null>(null);
//         boardServiceSpy = jasmine.createSpyObj('EditionBoardService', [], {
//             validationState: validationStateSignal,
//         });
//         metadataServiceSpy = jasmine.createSpyObj('GameMetadataService', ['isValid', 'getValidation']);

//         TestBed.configureTestingModule({
//             providers: [
//                 GameValidationService,
//                 { provide: EditionBoardService, useValue: boardServiceSpy },
//                 { provide: GameMetadataService, useValue: metadataServiceSpy },
//             ],
//         });

//         service = TestBed.inject(GameValidationService);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     it('should handle null board state', fakeAsync(() => {
//         metadataServiceSpy.isValid.and.returnValue(of(true));
//         metadataServiceSpy.getValidation.and.returnValue(of(mockValidMetadataValidation));

//         service.validate();
//         tick(0);
//         flush();

//         expect(service.currentValidation()).toEqual({
//             isValid: false,
//             errors: [VALIDATION_MESSAGES.boardNotInitialized],
//         });
//     }));

//     it('should validate with all valid states', fakeAsync(() => {
//         validationStateSignal.set(mockValidBoardState);
//         metadataServiceSpy.isValid.and.returnValue(of(true));
//         metadataServiceSpy.getValidation.and.returnValue(of(mockValidMetadataValidation));

//         service.validate();
//         tick(0);
//         flush();

//         expect(service.currentValidation()).toEqual({
//             isValid: true,
//             errors: [],
//         });
//     }));

//     it('should collect all possible board errors', fakeAsync(() => {
//         const invalidBoardState: BoardValidationState = {
//             ...mockValidBoardState,
//             flagRequirement: false,
//             spawnPointRequirements: false,
//             minimumItemsRequirements: false,
//             doorRequirements: false,
//             surfaceRequirements: false,
//             accessibility: false,
//         };

//         validationStateSignal.set(invalidBoardState);
//         metadataServiceSpy.isValid.and.returnValue(of(true));
//         metadataServiceSpy.getValidation.and.returnValue(of(mockValidMetadataValidation));

//         service.validate();
//         tick(0);
//         flush();

//         expect(service.currentValidation()).toEqual({
//             isValid: false,
//             errors: [
//                 VALIDATION_MESSAGES.flagRequirement,
//                 VALIDATION_MESSAGES.spawnPointRequirements,
//                 VALIDATION_MESSAGES.minimumItemsRequirements,
//                 VALIDATION_MESSAGES.doorRequirements,
//                 VALIDATION_MESSAGES.surfaceRequirements,
//                 VALIDATION_MESSAGES.accessibility,
//             ],
//         });
//     }));

//     it('should collect metadata errors when metadata validation fails', fakeAsync(() => {
//         const invalidMetadataValidation: GameMetadataValidation = {
//             name: { valid: false, errors: ['Name error 1', 'Name error 2'] },
//             description: { valid: false, errors: ['Description error'] },
//         };

//         validationStateSignal.set(mockValidBoardState);
//         metadataServiceSpy.isValid.and.returnValue(of(false));
//         metadataServiceSpy.getValidation.and.returnValue(of(invalidMetadataValidation));

//         service.validate();
//         tick(0);
//         flush();

//         expect(service.currentValidation()).toEqual({
//             isValid: false,
//             errors: ['Nom du jeu : Name error 1', 'Nom du jeu : Name error 2', 'Description du jeu : Description error'],
//         });
//     }));

//     it('should collect both board and metadata errors when both validations fail', fakeAsync(() => {
//         const invalidBoardState: BoardValidationState = {
//             ...mockValidBoardState,
//             flagRequirement: false,
//             minimumItemsRequirements: false,
//         };

//         const invalidMetadataValidation: GameMetadataValidation = {
//             name: { valid: false, errors: ['Name error'] },
//             description: { valid: false, errors: ['Description error'] },
//         };

//         validationStateSignal.set(invalidBoardState);
//         metadataServiceSpy.isValid.and.returnValue(of(false));
//         metadataServiceSpy.getValidation.and.returnValue(of(invalidMetadataValidation));

//         service.validate();
//         tick(0);
//         flush();

//         expect(service.currentValidation()).toEqual({
//             isValid: false,
//             errors: [
//                 VALIDATION_MESSAGES.flagRequirement,
//                 VALIDATION_MESSAGES.minimumItemsRequirements,
//                 'Nom du jeu : Name error',
//                 'Description du jeu : Description error',
//             ],
//         });
//     }));

//     it('should handle empty metadata validation errors', fakeAsync(() => {
//         const invalidMetadataValidation: GameMetadataValidation = {
//             name: { valid: false, errors: [] },
//             description: { valid: false, errors: [] },
//         };

//         validationStateSignal.set(mockValidBoardState);
//         metadataServiceSpy.isValid.and.returnValue(of(false));
//         metadataServiceSpy.getValidation.and.returnValue(of(invalidMetadataValidation));

//         service.validate();
//         tick(0);
//         flush();

//         expect(service.currentValidation()).toEqual({
//             isValid: true,
//             errors: [],
//         });
//     }));

//     it('should handle partially valid metadata validation', fakeAsync(() => {
//         const partiallyValidMetadataValidation: GameMetadataValidation = {
//             name: { valid: false, errors: ['Name error'] },
//             description: { valid: true, errors: [] },
//         };

//         validationStateSignal.set(mockValidBoardState);
//         metadataServiceSpy.isValid.and.returnValue(of(false));
//         metadataServiceSpy.getValidation.and.returnValue(of(partiallyValidMetadataValidation));

//         service.validate();
//         tick(0);
//         flush();

//         expect(service.currentValidation()).toEqual({
//             isValid: false,
//             errors: ['Nom du jeu : Name error'],
//         });
//     }));

//     it('should handle all board validation states individually', fakeAsync(() => {
//         const testCases = [
//             { state: { ...mockValidBoardState, flagRequirement: false }, error: VALIDATION_MESSAGES.flagRequirement },
//             { state: { ...mockValidBoardState, spawnPointRequirements: false }, error: VALIDATION_MESSAGES.spawnPointRequirements },
//             { state: { ...mockValidBoardState, minimumItemsRequirements: false }, error: VALIDATION_MESSAGES.minimumItemsRequirements },
//             { state: { ...mockValidBoardState, doorRequirements: false }, error: VALIDATION_MESSAGES.doorRequirements },
//             { state: { ...mockValidBoardState, surfaceRequirements: false }, error: VALIDATION_MESSAGES.surfaceRequirements },
//             { state: { ...mockValidBoardState, accessibility: false }, error: VALIDATION_MESSAGES.accessibility },
//         ];

//         for (const testCase of testCases) {
//             validationStateSignal.set(testCase.state);
//             metadataServiceSpy.isValid.and.returnValue(of(true));
//             metadataServiceSpy.getValidation.and.returnValue(of(mockValidMetadataValidation));

//             service.validate();
//             tick(0);
//             flush();

//             expect(service.currentValidation()).toEqual({
//                 isValid: false,
//                 errors: [testCase.error],
//             });
//         }
//     }));
// });
