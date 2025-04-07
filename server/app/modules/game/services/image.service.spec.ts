import { ImageService } from '@app/modules/game/services/image.service';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import * as fs from 'fs';
import * as path from 'path';

// Mock setup
jest.mock('path');
jest.mock('uuid', () => ({
    v4: jest.fn(() => 'mocked-uuid'),
}));

// Mock fs module with proper promises support
jest.mock('fs', () => ({
    // We keep existsSync only if it's used elsewhere, otherwise remove
    // existsSync: jest.fn(),
    // mkdirSync: jest.fn(), // Removed sync version
    promises: {
        writeFile: jest.fn(),
        unlink: jest.fn(),
        access: jest.fn(), // Added async access mock
        mkdir: jest.fn(), // Added async mkdir mock
    },
}));

describe('ImageService', () => {
    let service: ImageService;
    let configService: ConfigService;

    // Mock data
    const mockServerUrl = 'http://localhost:3000';
    const mockBase64Image = 'data:image/jpeg;base64,mockImageData';
    const mockUploadDir = '/mocked/path/uploads/images';

    beforeEach(async () => {
        jest.clearAllMocks();

        // Setup path mock
        (path.resolve as jest.Mock).mockReturnValue('/mocked/path');
        (path.join as jest.Mock).mockImplementation((...args) => args.join('/'));

        // Setup fs promises mock - Default to success/directory exists
        (fs.promises.writeFile as jest.Mock).mockResolvedValue(undefined);
        (fs.promises.unlink as jest.Mock).mockResolvedValue(undefined);
        (fs.promises.access as jest.Mock).mockResolvedValue(undefined); // Default: Dir exists
        (fs.promises.mkdir as jest.Mock).mockResolvedValue(undefined);

        const module: TestingModule = await Test.createTestingModule({
            providers: [
                ImageService,
                {
                    provide: ConfigService,
                    useValue: {
                        get: jest.fn((key) => {
                            if (key === 'SERVER_URL') return mockServerUrl;
                            return null;
                        }),
                    },
                },
            ],
        }).compile();

        service = module.get<ImageService>(ImageService);
        configService = module.get<ConfigService>(ConfigService);

        // Spy on the logger after service instantiation
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        jest.spyOn((service as any).logger, 'log').mockImplementation(() => {
            /* do nothing */
        });
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        jest.spyOn((service as any).logger, 'error').mockImplementation(() => {
            /* do nothing */
        });
        // eslint-disable-next-line @typescript-eslint/no-explicit-any
        jest.spyOn((service as any).logger, 'warn').mockImplementation(() => {
            /* do nothing */
        });
    });

    afterEach(() => {
        jest.restoreAllMocks(); // Use restoreAllMocks to clean up spies
    });

    it('should be defined', () => {
        expect(service).toBeDefined();
    });

    // Tests related to constructor are now testing onModuleInit
    describe('onModuleInit (ensureUploadDirectory)', () => {
        it('should create upload directory if it does not exist', async () => {
            // Arrange: Simulate directory not existing
            const accessError = new Error('ENOENT: no such file or directory') as NodeJS.ErrnoException;
            accessError.code = 'ENOENT';
            (fs.promises.access as jest.Mock).mockRejectedValueOnce(accessError);

            // Act: Trigger the initialization logic
            await service.onModuleInit();

            // Assert
            expect(fs.promises.access).toHaveBeenCalledWith(mockUploadDir);
            expect(fs.promises.mkdir).toHaveBeenCalledWith(mockUploadDir, { recursive: true });
        });

        it('should not create upload directory if it already exists', async () => {
            // Arrange: Default mock behavior (access resolves)

            // Act
            await service.onModuleInit();

            // Assert
            expect(fs.promises.access).toHaveBeenCalledWith(mockUploadDir);
            expect(fs.promises.mkdir).not.toHaveBeenCalled();
        });

        it('should throw an error if directory creation fails', async () => {
            // Arrange: Simulate directory not existing and mkdir failing
            const accessError = new Error('ENOENT: no such file or directory') as NodeJS.ErrnoException;
            accessError.code = 'ENOENT';
            (fs.promises.access as jest.Mock).mockRejectedValueOnce(accessError);
            const mockMkdirError = new Error('Failed to create directory');
            (fs.promises.mkdir as jest.Mock).mockRejectedValueOnce(mockMkdirError);

            // Act & Assert
            await expect(service.onModuleInit()).rejects.toThrow('Failed to create directory');
            expect(fs.promises.access).toHaveBeenCalledWith(mockUploadDir);
            expect(fs.promises.mkdir).toHaveBeenCalledWith(mockUploadDir, { recursive: true });
        });

        it('should throw an error if accessing the directory fails for reasons other than ENOENT', async () => {
            // Arrange: Simulate a different access error
            const accessError = new Error('Permission denied');
            (fs.promises.access as jest.Mock).mockRejectedValueOnce(accessError);

            // Act & Assert
            await expect(service.onModuleInit()).rejects.toThrow('Permission denied');
            expect(fs.promises.access).toHaveBeenCalledWith(mockUploadDir);
            expect(fs.promises.mkdir).not.toHaveBeenCalled();
        });
    });

    describe('saveImage', () => {
        it('should save a new image and return the filename', async () => {
            // Arrange
            const expectedFilename = 'mocked-uuid.jpeg';

            // Act
            const result = await service.saveImage(mockBase64Image);

            // Assert
            expect(fs.promises.writeFile).toHaveBeenCalledWith(`${mockUploadDir}/${expectedFilename}`, expect.any(Buffer));
            expect(result).toBe(expectedFilename);
        });

        it('should update an existing image if imageId is provided', async () => {
            // Arrange
            const existingImageId = 'existing-image.jpeg';

            // Act
            const result = await service.saveImage(mockBase64Image, existingImageId);

            // Assert
            expect(fs.promises.writeFile).toHaveBeenCalledWith(`${mockUploadDir}/${existingImageId}`, expect.any(Buffer));
            expect(result).toBe(existingImageId);
        });

        it('should ensure the correct extension is used', async () => {
            // Arrange
            const existingImageId = 'existing-image.png';
            const expectedFilename = 'existing-image.jpeg';

            // Act
            const result = await service.saveImage(mockBase64Image, existingImageId);

            // Assert
            expect(fs.promises.writeFile).toHaveBeenCalledWith(`${mockUploadDir}/${expectedFilename}`, expect.any(Buffer));
            expect(result).toBe(expectedFilename);
        });

        it('should add extension if none exists', async () => {
            // Arrange
            const existingImageId = 'existing-image';
            const expectedFilename = 'existing-image.jpeg';

            // Act
            const result = await service.saveImage(mockBase64Image, existingImageId);

            // Assert
            expect(fs.promises.writeFile).toHaveBeenCalledWith(`${mockUploadDir}/${expectedFilename}`, expect.any(Buffer));
            expect(result).toBe(expectedFilename);
        });

        it('should throw an error if image saving fails', async () => {
            // Arrange
            const mockError = new Error('Failed to save image');
            (fs.promises.writeFile as jest.Mock).mockRejectedValueOnce(mockError);

            // Act & Assert
            await expect(service.saveImage(mockBase64Image)).rejects.toThrow('Failed to save image');
        });

        it('should handle a non-error unknown error when saving image', async () => {
            // Arrange
            const nonError = 'Not an error instance';
            (fs.promises.writeFile as jest.Mock).mockRejectedValueOnce(nonError);

            // Act & Assert
            // The service re-throws the original error
            await expect(service.saveImage(mockBase64Image)).rejects.toBe(nonError);
        });
    });

    describe('deleteImage', () => {
        it('should call unlink to delete an image', async () => {
            // Arrange
            const imageId = 'image-to-delete.jpeg';

            // Act
            await service.deleteImage(imageId);

            // Assert
            expect(fs.promises.unlink).toHaveBeenCalledWith(`${mockUploadDir}/${imageId}`);
        });

        it('should log a warning and not throw if unlink fails with ENOENT (file not found)', async () => {
            // Arrange
            const imageId = 'non-existent-image.jpeg';
            const unlinkError = new Error('ENOENT: no such file or directory') as NodeJS.ErrnoException;
            unlinkError.code = 'ENOENT';
            (fs.promises.unlink as jest.Mock).mockRejectedValueOnce(unlinkError);

            // Act
            await service.deleteImage(imageId);

            // Assert
            expect(fs.promises.unlink).toHaveBeenCalledWith(`${mockUploadDir}/${imageId}`);
            expect((service as unknown as { logger: { warn: jest.Mock } }).logger.warn).toHaveBeenCalledWith(
                `Image file not found for deletion: ${imageId}`,
            );
            await expect(service.deleteImage(imageId)).resolves.not.toThrow();
        });

        it('should do nothing if imageId is empty', async () => {
            // Arrange
            const imageId = '';

            // Act
            await service.deleteImage(imageId);

            // Assert
            expect(fs.promises.unlink).not.toHaveBeenCalled();
        });

        it('should log error and not throw if deletion fails with other errors', async () => {
            // Arrange
            const imageId = 'image-to-delete.jpeg';
            const mockError = new Error('Permission denied');
            (fs.promises.unlink as jest.Mock).mockRejectedValueOnce(mockError);

            // Act & Assert
            await expect(service.deleteImage(imageId)).resolves.not.toThrow();
            expect(fs.promises.unlink).toHaveBeenCalledWith(`${mockUploadDir}/${imageId}`);
            expect((service as unknown as { logger: { error: jest.Mock } }).logger.error).toHaveBeenCalledWith(
                `Failed to delete image: ${mockError.message}`,
            );
        });

        it('should handle a non-error unknown error when deleting image', async () => {
            // Arrange
            const imageId = 'image-to-delete.jpeg';
            const nonError = 'Some random string error';
            (fs.promises.unlink as jest.Mock).mockRejectedValueOnce(nonError);

            // Act
            await service.deleteImage(imageId);

            // Assert
            expect(fs.promises.unlink).toHaveBeenCalledWith(`${mockUploadDir}/${imageId}`);
            expect((service as unknown as { logger: { error: jest.Mock } }).logger.error).toHaveBeenCalledWith(
                'Failed to delete image: Unknown error occurred',
            );
            await expect(service.deleteImage(imageId)).resolves.not.toThrow();
        });
    });

    describe('getImageUrl', () => {
        it('should return the complete URL for an image', () => {
            // Arrange
            const imageId = 'test-image.jpeg';
            const expectedUrl = `${mockServerUrl}/uploads/images/${imageId}`;

            // Act
            const result = service.getImageUrl(imageId);

            // Assert
            expect(configService.get).toHaveBeenCalledWith('SERVER_URL');
            expect(result).toBe(expectedUrl);
        });

        it('should return empty string if imageId is empty', () => {
            // Arrange
            const imageId = '';

            // Act
            const result = service.getImageUrl(imageId);

            // Assert
            expect(configService.get).not.toHaveBeenCalled();
            expect(result).toBe('');
        });
    });

    // ensureCorrectExtension is implicitly tested via saveImage tests
    // No need for separate tests unless its logic becomes complex
});
