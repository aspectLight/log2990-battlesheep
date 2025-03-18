// import { ACCESS_CODE_LENGTH } from '@app/modules/live-session/constants/access-code.constants';
// import { Logger } from '@nestjs/common';
// import { Test, TestingModule } from '@nestjs/testing';
// import { AccessCodeService } from './access-code.service';

// describe('AccessCodeService', () => {
//     let service: AccessCodeService;
//     let loggerMock: jest.Mocked<Logger>;

//     // Constants for testing
//     const MOCK_RANDOM_VALUE = 0.5;
//     const MOCK_TIMESTAMP = 1234567890;
//     const MAX_ATTEMPTS = 10;

//     // Constants for unique test values
//     const RANDOM_VALUE_1 = 0.1;
//     const RANDOM_VALUE_2 = 0.2;
//     const RANDOM_VALUE_3 = 0.3;
//     const RANDOM_VALUE_4 = 0.4;
//     const RANDOM_VALUE_5 = 0.5;
//     const TEST_CODE_COUNT = 5;

//     beforeEach(async () => {
//         // Reset mocks before each test
//         jest.clearAllMocks();

//         // Create a proper mock for the logger with all methods
//         loggerMock = {
//             log: jest.fn(),
//             error: jest.fn(),
//             warn: jest.fn(),
//             debug: jest.fn(),
//             verbose: jest.fn(),
//         } as unknown as jest.Mocked<Logger>;

//         const module: TestingModule = await Test.createTestingModule({
//             providers: [
//                 AccessCodeService,
//                 {
//                     provide: Logger,
//                     useValue: loggerMock,
//                 },
//             ],
//         }).compile();

//         service = module.get<AccessCodeService>(AccessCodeService);
//     });

//     describe('generateUniqueCode', () => {
//         it('should generate a code of correct length', () => {
//             // Set up the mock to return a specific value for testing
//             jest.spyOn(Math, 'random').mockReturnValue(MOCK_RANDOM_VALUE);

//             const code = service.generateUniqueCode();

//             expect(code.length).toBe(ACCESS_CODE_LENGTH);
//             expect(code).toMatch(/^\d+$/);

//             // Don't test exact logger messages as they're implementation details
//             expect(loggerMock.log).toHaveBeenCalled();
//         });

//         it('should generate unique codes', () => {
//             // Create predictable random values
//             let callCount = 0;
//             const TEST_UNIQUE_VALUES = [RANDOM_VALUE_1, RANDOM_VALUE_2, RANDOM_VALUE_3, RANDOM_VALUE_4, RANDOM_VALUE_5];

//             jest.spyOn(global.Math, 'random').mockImplementation(() => {
//                 return TEST_UNIQUE_VALUES[callCount++ % TEST_UNIQUE_VALUES.length];
//             });

//             const codes = new Set<string>();
//             for (let i = 0; i < TEST_CODE_COUNT; i++) {
//                 codes.add(service.generateUniqueCode());
//             }

//             expect(codes.size).toBe(TEST_CODE_COUNT);
//         });

//         it('should use timestamp fallback after max attempts', () => {
//             // Mock the dateTime service to return a fixed value
//             jest.spyOn(Date, 'now').mockReturnValue(MOCK_TIMESTAMP);

//             // Mock random to always return the same code (which will be "in use")
//             jest.spyOn(Math, 'random').mockReturnValue(MOCK_RANDOM_VALUE);

//             // Mark some codes as already in use to trigger fallback
//             for (let i = 0; i < MAX_ATTEMPTS; i++) {
//                 service.reserveCode('5000');
//             }

//             const code = service.generateUniqueCode();

//             expect(code.length).toBe(ACCESS_CODE_LENGTH);
//             expect(code).toMatch(/^\d+$/);

//             // Don't test exact logger messages as they're implementation details
//             expect(loggerMock.warn).toHaveBeenCalled();

//             // Verify timestamp fallback was used
//             // The timestamp 1234567890 should be sliced to last ACCESS_CODE_LENGTH digits
//             expect(code).toBe('7890');
//         });

//         it('should add newly generated code to used codes', () => {
//             // Generate code and verify it's in use
//             const code = service.generateUniqueCode();
//             expect(service.isCodeInUse(code)).toBe(true);
//         });
//     });

//     describe('reserveCode', () => {
//         it('should reserve a code not in use', () => {
//             const newCode = '1234';

//             // Make sure the code doesn't exist yet
//             expect(service.isCodeInUse(newCode)).toBe(false);

//             // Reserve it
//             const result = service.reserveCode(newCode);

//             expect(result).toBe(true);
//             expect(service.isCodeInUse(newCode)).toBe(true);
//         });

//         it('should not reserve an already used code', () => {
//             // Generate a code which will be automatically added to used codes
//             const code = service.generateUniqueCode();

//             // Try to reserve it again
//             const result = service.reserveCode(code);

//             expect(result).toBe(false);
//         });
//     });

//     describe('releaseCode', () => {
//         it('should release a used code', () => {
//             // Generate a code which will be automatically added to used codes
//             const code = service.generateUniqueCode();

//             // Release it
//             const result = service.releaseCode(code);

//             expect(result).toBe(true);
//             expect(service.isCodeInUse(code)).toBe(false);
//         });

//         it('should return false when releasing an unused code', () => {
//             const unusedCode = '9999';

//             // Make sure it's not already in use
//             expect(service.isCodeInUse(unusedCode)).toBe(false);

//             // Try to release it
//             const result = service.releaseCode(unusedCode);

//             expect(result).toBe(false);
//         });
//     });

//     describe('isCodeInUse', () => {
//         it('should return true for a code in use', () => {
//             // Generate a code (automatically added to used codes)
//             const code = service.generateUniqueCode();

//             const result = service.isCodeInUse(code);

//             expect(result).toBe(true);
//         });

//         it('should return false for a code not in use', () => {
//             const unusedCode = '9876';

//             const result = service.isCodeInUse(unusedCode);

//             expect(result).toBe(false);
//         });
//     });

//     describe('isValidFormat', () => {
//         it('should return true for a code with correct length and format', () => {
//             const validCode = '1234';

//             const result = service.isValidFormat(validCode);

//             expect(result).toBe(true);
//         });

//         it('should return false for a code with incorrect length', () => {
//             const tooShortCode = '123';
//             const tooLongCode = '12345';

//             const resultShort = service.isValidFormat(tooShortCode);
//             const resultLong = service.isValidFormat(tooLongCode);

//             expect(resultShort).toBe(false);
//             expect(resultLong).toBe(false);
//         });

//         it('should return false for non-numeric code', () => {
//             const nonNumericCode = 'abcd';
//             const mixedCode = '12ab';

//             const resultNonNumeric = service.isValidFormat(nonNumericCode);
//             const resultMixed = service.isValidFormat(mixedCode);

//             expect(resultNonNumeric).toBe(false);
//             expect(resultMixed).toBe(false);
//         });
//     });

//     describe('isValidCode', () => {
//         it('should return true for a code with valid format that is in use', () => {
//             // Generate a code (automatically added to used codes)
//             const code = service.generateUniqueCode();

//             const result = service.isValidCode(code);

//             expect(result).toBe(true);
//         });

//         it('should return false for a code with valid format but not in use', () => {
//             const validFormatButUnused = '1234';

//             // Make sure it's not in use
//             expect(service.isCodeInUse(validFormatButUnused)).toBe(false);

//             const result = service.isValidCode(validFormatButUnused);

//             expect(result).toBe(false);
//         });

//         it('should return false for a code with invalid format', () => {
//             const invalidFormatCode = 'abcd';

//             const result = service.isValidCode(invalidFormatCode);

//             expect(result).toBe(false);
//         });
//     });
// });
