import { Result, safeAsync, tryCatch, tryCatchSync } from './async-utils';

describe('Async Utils', () => {
    describe('tryCatch', () => {
        it('should return data on successful promise', async () => {
            // Arrange
            const expectedData = 'test-data';
            const promise = Promise.resolve(expectedData);

            // Act
            const result = await tryCatch(promise);

            // Assert
            expect(result.data).toBe(expectedData);
            expect(result.error).toBeNull();
        });

        it('should return error on rejected promise', async () => {
            // Arrange
            const expectedError = new Error('test-error');
            const promise = Promise.reject(expectedError);

            // Act
            const result = await tryCatch(promise);

            // Assert
            expect(result.data).toBeNull();
            expect(result.error).toBe(expectedError);
        });
    });

    describe('tryCatchSync', () => {
        it('should return data on successful function execution', () => {
            // Arrange
            const expectedData = 'test-data';
            const fn = () => expectedData;

            // Act
            const result = tryCatchSync(fn);

            // Assert
            expect(result.data).toBe(expectedData);
            expect(result.error).toBeNull();
        });

        it('should return error on function throwing', () => {
            // Arrange
            const expectedError = new Error('test-error');
            const fn = () => {
                throw expectedError;
            };

            // Act
            const result = tryCatchSync(fn);

            // Assert
            expect(result.data).toBeNull();
            expect(result.error).toBe(expectedError);
        });
    });

    describe('safeAsync', () => {
        it('should return data on successful async function', async () => {
            // Arrange
            const expectedData = 'test-data';
            const asyncFn = async () => expectedData;

            // Act
            const result = await safeAsync(asyncFn);

            // Assert
            expect(result.data).toBe(expectedData);
            expect(result.error).toBeNull();
        });

        it('should return error on async function throwing', async () => {
            // Arrange
            const expectedError = new Error('test-error');
            const asyncFn = async () => {
                throw expectedError;
            };

            // Act
            const result = await safeAsync(asyncFn);

            // Assert
            expect(result.data).toBeNull();
            expect(result.error).toBe(expectedError);
        });
    });

    // Test the Result type for full coverage
    describe('Result type', () => {
        it('should handle Success type', () => {
            // Arrange
            const successResult: Result<string> = {
                data: 'test-data',
                error: null,
            };

            // Assert
            expect(successResult.data).toBe('test-data');
            expect(successResult.error).toBeNull();
        });

        it('should handle Failure type', () => {
            // Arrange
            const error = new Error('test-error');
            const failureResult: Result<string> = {
                data: null,
                error,
            };

            // Assert
            expect(failureResult.data).toBeNull();
            expect(failureResult.error).toBe(error);
        });
    });
});
