// import { TestBed } from '@angular/core/testing';
// import { GAME_METADATA } from '@app/constants/game-validation-messages.constants';
// import { GameMetadata } from '@app/interfaces/game.interface';
// import { GameMetadataService } from './game-metadata.service';

// describe('GameMetadataService', () => {
//     let service: GameMetadataService;

//     beforeEach(() => {
//         TestBed.configureTestingModule({
//             providers: [GameMetadataService],
//         });
//         service = TestBed.inject(GameMetadataService);
//     });

//     it('should be created', () => {
//         expect(service).toBeTruthy();
//     });

//     describe('initialize', () => {
//         it('should initialize with empty metadata when no initial data provided', () => {
//             service.initialize();
//             service.getMetadata().subscribe((metadata) => {
//                 expect(metadata).toEqual({ name: '', description: '' });
//             });
//         });

//         it('should initialize with provided metadata', () => {
//             const initialMetadata = {
//                 name: 'Test Game',
//                 description: 'Test Description',
//             } as GameMetadata;
//             service.initialize(initialMetadata);
//             service.getMetadata().subscribe((metadata) => {
//                 expect(metadata.name).toBe(initialMetadata.name);
//                 expect(metadata.description).toBe(initialMetadata.description);
//             });
//         });

//         it('should initialize with partial metadata (name only)', () => {
//             service.initialize({ name: 'Test Game' });
//             service.getMetadata().subscribe((metadata) => {
//                 expect(metadata.name).toBe('Test Game');
//                 expect(metadata.description).toBe('');
//             });
//         });

//         it('should initialize with partial metadata (description only)', () => {
//             service.initialize({ description: 'Test Description' });
//             service.getMetadata().subscribe((metadata) => {
//                 expect(metadata.name).toBe('');
//                 expect(metadata.description).toBe('Test Description');
//             });
//         });
//     });

//     describe('getCurrentMetadata', () => {
//         it('should return current metadata', () => {
//             const metadata = service.getCurrentMetadata();
//             expect(metadata).toEqual({ name: '', description: '' });
//         });
//     });

//     describe('updateName', () => {
//         it('should update name and validate correctly for valid input', () => {
//             const validName = 'Test'; // 4 characters is valid (between 3 and 10)
//             service.updateName(validName);

//             service.getValidation().subscribe((validation) => {
//                 expect(validation.name.valid).toBe(true);
//                 expect(validation.name.errors).toEqual([]);
//             });

//             service.getMetadata().subscribe((metadata) => {
//                 expect(metadata.name).toBe(validName);
//             });
//         });

//         it('should fail validation for name shorter than minimum length', () => {
//             const shortName = 'A';
//             service.updateName(shortName);

//             service.getValidation().subscribe((validation) => {
//                 expect(validation.name.valid).toBe(false);
//                 expect(validation.name.errors).toContain(GAME_METADATA.name.validation.minLengthError);
//             });
//         });

//         it('should fail validation for name longer than maximum length', () => {
//             const longName = 'A'.repeat(GAME_METADATA.name.maxLength + 1);
//             service.updateName(longName);

//             service.getValidation().subscribe((validation) => {
//                 expect(validation.name.valid).toBe(false);
//                 expect(validation.name.errors).toContain(GAME_METADATA.name.validation.maxLengthError);
//             });
//         });

//         it('should fail validation for name with invalid characters', () => {
//             const invalidName = 'Game@Name#123';
//             service.updateName(invalidName);

//             service.getValidation().subscribe((validation) => {
//                 expect(validation.name.valid).toBe(false);
//                 expect(validation.name.errors).toContain(GAME_METADATA.name.validation.invalidCharsError);
//             });
//         });

//         it('should fail validation for whitespace-only name', () => {
//             const whitespaceOnlyName = '   ';
//             service.updateName(whitespaceOnlyName);

//             service.getValidation().subscribe((validation) => {
//                 expect(validation.name.valid).toBe(false);
//                 expect(validation.name.errors).toContain(GAME_METADATA.name.validation.whitespaceError);
//             });
//         });
//     });

//     describe('updateDescription', () => {
//         it('should update description and validate correctly for valid input', () => {
//             const validDescription = 'Valid desc'; // 10 characters is valid (between 6 and 15)
//             service.updateDescription(validDescription);

//             service.getValidation().subscribe((validation) => {
//                 expect(validation.description.valid).toBe(true);
//                 expect(validation.description.errors).toEqual([]);
//             });

//             service.getMetadata().subscribe((metadata) => {
//                 expect(metadata.description).toBe(validDescription);
//             });
//         });

//         it('should fail validation for description shorter than minimum length', () => {
//             const shortDescription = 'Short';
//             service.updateDescription(shortDescription);

//             service.getValidation().subscribe((validation) => {
//                 expect(validation.description.valid).toBe(false);
//                 expect(validation.description.errors).toContain(GAME_METADATA.description.validation.minLengthError);
//             });
//         });

//         it('should fail validation for description longer than maximum length', () => {
//             const longDescription = 'A'.repeat(GAME_METADATA.description.maxLength + 1);
//             service.updateDescription(longDescription);

//             service.getValidation().subscribe((validation) => {
//                 expect(validation.description.valid).toBe(false);
//                 expect(validation.description.errors).toContain(GAME_METADATA.description.validation.maxLengthError);
//             });
//         });

//         it('should fail validation for whitespace-only description', () => {
//             const whitespaceOnlyDescription = '   ';
//             service.updateDescription(whitespaceOnlyDescription);

//             service.getValidation().subscribe((validation) => {
//                 expect(validation.description.valid).toBe(false);
//                 expect(validation.description.errors).toContain(GAME_METADATA.description.validation.whitespaceError);
//             });
//         });
//     });

//     describe('isValid', () => {
//         it('should return false when neither name nor description is valid', () => {
//             service.updateName('');
//             service.updateDescription('');

//             service.isValid().subscribe((isValid) => {
//                 expect(isValid).toBe(false);
//             });
//         });

//         it('should return false when only name is valid', () => {
//             service.updateName('Valid Name');
//             service.updateDescription('');

//             service.isValid().subscribe((isValid) => {
//                 expect(isValid).toBe(false);
//             });
//         });

//         it('should return false when only description is valid', () => {
//             service.updateName('');
//             service.updateDescription('Valid description that meets minimum length');

//             service.isValid().subscribe((isValid) => {
//                 expect(isValid).toBe(false);
//             });
//         });

//         it('should return true when both name and description are valid', () => {
//             service.updateName('Valid'); // Valid name (5 chars, 3-10 allowed)
//             service.updateDescription('Valid desc'); // Valid description (10 chars, 6-15 allowed)
//             service.isValid().subscribe((isValid) => {
//                 expect(isValid).toBe(true);
//             });
//         });
//     });

//     describe('ngOnDestroy', () => {
//         it('should complete observables on destroy', () => {
//             // Create spies for the complete method on BehaviorSubject
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             const metadataSpy = spyOn((service as any).metadata, 'complete');
//             // eslint-disable-next-line @typescript-eslint/no-explicit-any
//             const validationSpy = spyOn((service as any).validation, 'complete');

//             // Call the ngOnDestroy method
//             service.ngOnDestroy();

//             // Verify that complete was called on both subjects
//             expect(metadataSpy).toHaveBeenCalled();
//             expect(validationSpy).toHaveBeenCalled();
//         });
//     });

//     describe('getValidation', () => {
//         it('should return validation observable', () => {
//             let validation: unknown;
//             service.getValidation().subscribe((val) => (validation = val));

//             expect(validation).toBeDefined();
//             expect(validation.name).toBeDefined();
//             expect(validation.description).toBeDefined();
//         });
//     });

//     describe('reset', () => {
//         it('should reset metadata and validation to initial state', () => {
//             // Setup non-default state
//             service.updateName('Valid Name');
//             service.updateDescription('Valid description that meets minimum length');

//             // Verify non-default state
//             let metadata: unknown;
//             service.getMetadata().subscribe((val) => (metadata = val));
//             expect(metadata.name).toBe('Valid Name');
//             expect(metadata.description).toBe('Valid description that meets minimum length');

//             // Reset
//             service.reset();

//             // Verify reset state
//             service.getMetadata().subscribe((val) => (metadata = val));
//             expect(metadata.name).toBe('');
//             expect(metadata.description).toBe('');

//             // Verify validation reset
//             let validation: unknown;
//             service.getValidation().subscribe((val) => (validation = val));
//             expect(validation.name.valid).toBe(false);
//             expect(validation.description.valid).toBe(false);
//         });
//     });

//     describe('multiple validation errors', () => {
//         it('should report multiple name validation errors when applicable', () => {
//             const invalidName = '@'.repeat(GAME_METADATA.name.maxLength + 1);
//             service.updateName(invalidName);

//             let validation: unknown;
//             service.getValidation().subscribe((val) => (validation = val));

//             expect(validation.name.errors.length).toBeGreaterThan(1);
//             expect(validation.name.errors).toContain(GAME_METADATA.name.validation.maxLengthError);
//             expect(validation.name.errors).toContain(GAME_METADATA.name.validation.invalidCharsError);
//         });
//     });
// });
