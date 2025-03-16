import { ACCESS_CODE_LENGTH } from '@app/modules/live-session/constants/access-code.constants';
import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { AccessCodeService } from './access-code.service';

describe('AccessCodeService', () => {
    let service: AccessCodeService;
    let loggerMock: Record<string, jest.Mock>;

    // Constants for testing
    const TEST_RANDOM_VALUE = 0.5;
    const TEST_TIMESTAMP = 1234567890;
    // Define each value separately to avoid magic number linting errors
    const TEST_VALUE_1 = 0.1;
    const TEST_VALUE_2 = 0.2;
    const TEST_VALUE_3 = 0.3;
    const TEST_VALUE_4 = 0.4;
    const TEST_VALUE_5 = 0.5;
    const TEST_UNIQUE_VALUES = [TEST_VALUE_1, TEST_VALUE_2, TEST_VALUE_3, TEST_VALUE_4, TEST_VALUE_5];
    const TEST_CODE_COUNT = 5;
    const MAX_ATTEMPTS = 10;

    beforeEach(async () => {
        // Reset mocks before each test
        jest.clearAllMocks();

        loggerMock = {
            debug: jest.fn(),
            log: jest.fn(),
            warn: jest.fn(),
            error: jest.fn(),
            verbose: jest.fn(),
        };

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                AccessCodeService,
                {
                    provide: Logger,
                    useValue: loggerMock,
                },
            ],
        }).compile();

        service = module.get<AccessCodeService>(AccessCodeService);
    });

    describe('generateUniqueCode', () => {
        it('should generate a code of correct length', () => {
            // Mock Math.random for predictable output
            jest.spyOn(global.Math, 'random').mockReturnValue(TEST_RANDOM_VALUE);

            const code = service.generateUniqueCode();

            expect(code.length).toBe(ACCESS_CODE_LENGTH);
            expect(code).toMatch(/^\d+$/);
            expect(loggerMock.log).toHaveBeenCalledWith(`Generated access code: ${code}`);
        });

        it('should generate unique codes', () => {
            // Create predictable random values
            let callCount = 0;

            jest.spyOn(global.Math, 'random').mockImplementation(() => {
                return TEST_UNIQUE_VALUES[callCount++ % TEST_UNIQUE_VALUES.length];
            });

            const codes = new Set<string>();
            for (let i = 0; i < TEST_CODE_COUNT; i++) {
                codes.add(service.generateUniqueCode());
            }

            expect(codes.size).toBe(TEST_CODE_COUNT);
        });

        it('should use timestamp fallback after max attempts', () => {
            // Mock Date.now for predictable output
            const mockDate = jest.spyOn(Date, 'now').mockReturnValue(TEST_TIMESTAMP);

            // Mock Math.random to always return the same value to trigger duplicate codes
            jest.spyOn(global.Math, 'random').mockReturnValue(TEST_RANDOM_VALUE);

            // Generate one code first to add it to used codes
            service.generateUniqueCode();

            // Reset the logger.warn mock to count calls
            loggerMock.warn.mockReset();

            // Next generation should eventually trigger fallback
            const code = service.generateUniqueCode();

            expect(code.length).toBe(ACCESS_CODE_LENGTH);
            expect(code).toMatch(/^\d+$/);
            expect(loggerMock.warn).toHaveBeenCalledWith(`Failed to generate a unique code after ${MAX_ATTEMPTS} attempts`);

            // Verify timestamp fallback was used
            // The timestamp 1234567890 should be sliced to last ACCESS_CODE_LENGTH digits
            const expectedSuffix = TEST_TIMESTAMP.toString().slice(-ACCESS_CODE_LENGTH);
            expect(code.endsWith(expectedSuffix)).toBe(true);

            mockDate.mockRestore();
        });

        it('should add newly generated code to used codes', () => {
            // Generate code and verify it's in use
            const code = service.generateUniqueCode();
            expect(service.isCodeInUse(code)).toBe(true);
        });
    });

    describe('reserveCode', () => {
        it('should reserve a code not in use', () => {
            const newCode = '1234';

            // Make sure the code doesn't exist yet
            expect(service.isCodeInUse(newCode)).toBe(false);

            // Reserve it
            const result = service.reserveCode(newCode);

            expect(result).toBe(true);
            expect(service.isCodeInUse(newCode)).toBe(true);
        });

        it('should not reserve an already used code', () => {
            // Generate a code which will be automatically added to used codes
            const code = service.generateUniqueCode();

            // Try to reserve it again
            const result = service.reserveCode(code);

            expect(result).toBe(false);
        });
    });

    describe('releaseCode', () => {
        it('should release a used code', () => {
            // Generate a code which will be automatically added to used codes
            const code = service.generateUniqueCode();

            // Release it
            const result = service.releaseCode(code);

            expect(result).toBe(true);
            expect(service.isCodeInUse(code)).toBe(false);
        });

        it('should return false when releasing an unused code', () => {
            const unusedCode = '9999';

            // Make sure it's not already in use
            expect(service.isCodeInUse(unusedCode)).toBe(false);

            // Try to release it
            const result = service.releaseCode(unusedCode);

            expect(result).toBe(false);
        });
    });

    describe('isCodeInUse', () => {
        it('should return true for a code in use', () => {
            // Generate a code (automatically added to used codes)
            const code = service.generateUniqueCode();

            const result = service.isCodeInUse(code);

            expect(result).toBe(true);
        });

        it('should return false for a code not in use', () => {
            const unusedCode = '9876';

            const result = service.isCodeInUse(unusedCode);

            expect(result).toBe(false);
        });
    });

    describe('isValidFormat', () => {
        it('should return true for a code with correct length and format', () => {
            const validCode = '1234';

            const result = service.isValidFormat(validCode);

            expect(result).toBe(true);
        });

        it('should return false for a code with incorrect length', () => {
            const tooShortCode = '123';
            const tooLongCode = '12345';

            const resultShort = service.isValidFormat(tooShortCode);
            const resultLong = service.isValidFormat(tooLongCode);

            expect(resultShort).toBe(false);
            expect(resultLong).toBe(false);
        });

        it('should return false for non-numeric code', () => {
            const nonNumericCode = 'abcd';
            const mixedCode = '12ab';

            const resultNonNumeric = service.isValidFormat(nonNumericCode);
            const resultMixed = service.isValidFormat(mixedCode);

            expect(resultNonNumeric).toBe(false);
            expect(resultMixed).toBe(false);
        });
    });

    describe('isValidCode', () => {
        it('should return true for a code with valid format that is in use', () => {
            // Generate a code (automatically added to used codes)
            const code = service.generateUniqueCode();

            const result = service.isValidCode(code);

            expect(result).toBe(true);
        });

        it('should return false for a code with valid format but not in use', () => {
            const validFormatButUnused = '1234';

            // Make sure it's not in use
            expect(service.isCodeInUse(validFormatButUnused)).toBe(false);

            const result = service.isValidCode(validFormatButUnused);

            expect(result).toBe(false);
        });

        it('should return false for a code with invalid format', () => {
            const invalidFormatCode = 'abcd';

            const result = service.isValidCode(invalidFormatCode);

            expect(result).toBe(false);
        });
    });
});
