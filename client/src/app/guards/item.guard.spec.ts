import { ItemType } from '@common/enums/item.enum';
import { isValidItemType } from './item.guard';

fdescribe('Item Guards', () => {
    describe('isValidItemType', () => {
        it('should return true for valid ItemType values', () => {
            // Arrange
            const validItemTypes = Object.values(ItemType);

            // Act & Assert
            validItemTypes.forEach((itemType) => {
                expect(isValidItemType(itemType)).toBeTruthy();
            });
        });

        it('should return false for null value', () => {
            // Arrange
            const value = null;

            // Act
            const result = isValidItemType(value);

            // Assert
            expect(result).toBeFalsy();
        });

        it('should return false for undefined value', () => {
            // Arrange
            const value = undefined;

            // Act
            const result = isValidItemType(value);

            // Assert
            expect(result).toBeFalsy();
        });

        it('should return false for non-string values', () => {
            // Arrange
            // eslint-disable-next-line @typescript-eslint/no-magic-numbers
            const nonStringValues = [123, true, {}, []];

            // Act & Assert
            nonStringValues.forEach((value) => {
                expect(isValidItemType(value)).toBeFalsy();
            });
        });

        it('should return false for invalid string values', () => {
            // Arrange
            const invalidStringValues = ['', 'invalid', 'unknown', 'POTION', 'not-an-item'];

            // Act & Assert
            invalidStringValues.forEach((value) => {
                expect(isValidItemType(value)).toBeFalsy();
            });
        });
    });
});
