import { TestBed } from '@angular/core/testing';
import { GameSizeConverter } from '@app/utils/game-size.converter';
import { GameSize } from '@common/enums/game-size.enum';

const converter = GameSizeConverter;

const SMALL_GRID_SIZE = 10;
const MEDIUM_GRID_SIZE = 15;
const LARGE_GRID_SIZE = 20;

describe('GameSizeConverter', () => {
    beforeEach(() => {
        TestBed.configureTestingModule({});
    });

    describe('toNumber', () => {
        it('should convert Small game size to 10', () => {
            const inputSize = GameSize.Small;
            const expectedSize = SMALL_GRID_SIZE;

            const actualSize = converter.toNumber(inputSize);

            expect(actualSize).toBe(expectedSize);
            expect(GameSizeConverter.toNumber(inputSize)).toBe(expectedSize);
        });

        it('should convert Medium game size to 15', () => {
            const inputSize = GameSize.Medium;
            const expectedSize = MEDIUM_GRID_SIZE;

            const actualSize = converter.toNumber(inputSize);

            expect(actualSize).toBe(expectedSize);
            expect(GameSizeConverter.toNumber(inputSize)).toBe(expectedSize);
        });

        it('should convert Large game size to 20', () => {
            const inputSize = GameSize.Large;
            const expectedSize = LARGE_GRID_SIZE;

            const actualSize = converter.toNumber(inputSize);

            expect(actualSize).toBe(expectedSize);
            expect(GameSizeConverter.toNumber(inputSize)).toBe(expectedSize);
        });

        it('should throw an error for invalid game size', () => {
            const inputSize = 'InvalidSize' as GameSize;
            const expectedErrorMessage = `Invalid game size: ${inputSize}`;

            expect(() => {
                converter.toNumber(inputSize);
            }).toThrowError(expectedErrorMessage);

            expect(() => {
                GameSizeConverter.toNumber(inputSize);
            }).toThrowError(expectedErrorMessage);
        });

        it('should throw an error for undefined game size', () => {
            const inputSize = undefined as unknown as GameSize;
            const expectedErrorMessage = `Invalid game size: ${inputSize}`;

            expect(() => {
                converter.toNumber(inputSize);
            }).toThrowError(expectedErrorMessage);

            expect(() => {
                GameSizeConverter.toNumber(inputSize);
            }).toThrowError(expectedErrorMessage);
        });

        it('should use internal size map for conversion', () => {
            const smallSize = converter.toNumber(GameSize.Small);
            const mediumSize = converter.toNumber(GameSize.Medium);
            const largeSize = converter.toNumber(GameSize.Large);

            expect(smallSize).toBe(SMALL_GRID_SIZE);
            expect(mediumSize).toBe(MEDIUM_GRID_SIZE);
            expect(largeSize).toBe(LARGE_GRID_SIZE);
        });
    });
});
