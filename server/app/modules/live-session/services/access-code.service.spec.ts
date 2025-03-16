import { Logger } from '@nestjs/common';
import { Test, TestingModule } from '@nestjs/testing';
import { ACCESS_CODE_LENGTH } from '../constants/access-code.constants';
import { AccessCodeService } from './access-code.service';

describe('AccessCodeService', () => {
    let service: AccessCodeService;
    let logger: Logger;

    beforeEach(async () => {
        const loggerMock = {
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
        logger = module.get<Logger>(Logger);
    });

    describe('generateUniqueCode', () => {
        it('should generate a code of correct length', () => {
            const code = service.generateUniqueCode();
            expect(code.length).toBe(ACCESS_CODE_LENGTH);
            expect(code).toMatch(/^\d+$/);
            expect(logger.log).toHaveBeenCalledWith(`Generated access code: ${code}`);
        });

        it('should generate unique codes', () => {
            const codes = new Set<string>();
            for (let i = 0; i < 5; i++) {
                codes.add(service.generateUniqueCode());
            }
            expect(codes.size).toBe(5);
        });

        it('should use timestamp fallback after max attempts', () => {
            // Mock Math.random to always return the same value
            const mockRandom = jest.spyOn(Math, 'random').mockReturnValue(0.5);

            // Generate multiple codes to trigger the fallback
            for (let i = 0; i < 15; i++) {
                const code = service.generateUniqueCode();
                expect(code.length).toBe(ACCESS_CODE_LENGTH);
                expect(code).toMatch(/^\d+$/);
            }

            expect(logger.warn).toHaveBeenCalledWith('Failed to generate a unique code after 10 attempts');
            mockRandom.mockRestore();
        });
    });

    describe('reserveCode', () => {
        it('should reserve a valid code', () => {
            // Create a new code that's not already in the usedCodes set
            const mockCode = '1234'.padStart(ACCESS_CODE_LENGTH, '0');
            jest.spyOn(service, 'isCodeInUse').mockReturnValueOnce(false);
            jest.spyOn(service, 'isValidFormat').mockReturnValueOnce(true);

            expect(service.reserveCode(mockCode)).toBe(true);
            expect(service.isCodeInUse(mockCode)).toBe(true);
        });

        it('should not reserve an already used code', () => {
            const code = service.generateUniqueCode();
            expect(service.reserveCode(code)).toBe(false);
        });

        it('should not reserve an invalid code', () => {
            expect(service.reserveCode('invalid')).toBe(false);
            expect(service.reserveCode('12')).toBe(false);
            expect(service.reserveCode('abcd')).toBe(false);
        });
    });

    describe('releaseCode', () => {
        it('should release a used code', () => {
            const code = service.generateUniqueCode();
            expect(service.releaseCode(code)).toBe(true);
            expect(service.isCodeInUse(code)).toBe(false);
        });

        it('should return false when releasing an unused code', () => {
            expect(service.releaseCode('12345')).toBe(false);
        });
    });

    describe('isCodeInUse', () => {
        it('should return true for used code', () => {
            const code = service.generateUniqueCode();
            expect(service.isCodeInUse(code)).toBe(true);
        });

        it('should return false for unused code', () => {
            expect(service.isCodeInUse('12345')).toBe(false);
        });
    });

    describe('isValidFormat', () => {
        it('should return true for valid format', () => {
            const code = '1234'.padStart(ACCESS_CODE_LENGTH, '0');
            expect(service.isValidFormat(code)).toBe(true);
        });

        it('should return false for invalid length', () => {
            expect(service.isValidFormat('123')).toBe(false);
            expect(service.isValidFormat('12345')).toBe(false);
        });

        it('should return false for non-numeric characters', () => {
            const code = 'abcd'.padStart(ACCESS_CODE_LENGTH, '0');
            expect(service.isValidFormat(code)).toBe(false);
        });
    });

    describe('isValidCode', () => {
        it('should return true for valid and used code', () => {
            const code = service.generateUniqueCode();
            expect(service.isValidCode(code)).toBe(true);
        });

        it('should return false for valid but unused code', () => {
            const code = '1234'.padStart(ACCESS_CODE_LENGTH, '0');
            expect(service.isValidCode(code)).toBe(false);
        });

        it('should return false for invalid format', () => {
            expect(service.isValidCode('invalid')).toBe(false);
            expect(service.isValidCode('123')).toBe(false);
            expect(service.isValidCode('abcd')).toBe(false);
        });
    });
});
