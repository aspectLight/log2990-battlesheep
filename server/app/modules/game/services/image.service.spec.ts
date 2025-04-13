import { ImageService } from '@app/modules/game/services/image.service';
import { ConfigService } from '@nestjs/config';
import { Test, TestingModule } from '@nestjs/testing';
import * as fs from 'fs/promises';

// Mock implementations
jest.mock('path', () => ({
    resolve: jest.fn(() => '/mocked/path'),
    join: jest.fn((...args) => args.join('/'))
}));

jest.mock('uuid', () => ({
    v4: jest.fn(() => 'mocked-uuid')
}));

// Mock fs/promises
jest.mock('fs/promises', () => ({
    writeFile: jest.fn().mockResolvedValue(undefined),
    unlink: jest.fn().mockResolvedValue(undefined),
    mkdir: jest.fn().mockResolvedValue(undefined)
}));

// Create a test implementation of the service to expose private methods
class TestImageService extends ImageService {
    public getMockUploadDir(): string {
        return '/mocked/path/uploads/images';
    }

    public testEnsureUploadDirectory(): Promise<void> {
        return this['ensureUploadDirectory']();
    }

    public testEnsureCorrectExtension(filename: string): string {
        return this['ensureCorrectExtension'](filename);
    }
}

fdescribe('ImageService', () => {
    let service: TestImageService;
    let configService: ConfigService;
    
    // Mock data
    const mockServerUrl = 'http://localhost:3000';
    const mockBase64Image = 'data:image/jpeg;base64,mockImageData';
    
    beforeEach(async () => {
        // Clear all mocks
        jest.clearAllMocks();
        
        const module: TestingModule = await Test.createTestingModule({
            providers: [
                TestImageService,
                {
                    provide: ConfigService,
                    useValue: {
                        get: jest.fn((key) => {
                            if (key === 'SERVER_URL') return mockServerUrl;
                            return null;
                        })
                    }
                }
            ]
        }).compile();
        
        service = module.get<TestImageService>(TestImageService);
        configService = module.get<ConfigService>(ConfigService);
        
        // Mock the logger methods
        jest.spyOn(service['logger'], 'log').mockImplementation(jest.fn());
        jest.spyOn(service['logger'], 'error').mockImplementation(jest.fn());
        jest.spyOn(service['logger'], 'warn').mockImplementation(jest.fn());
    });
    
    it('should be defined', () => {
        expect(service).toBeDefined();
    });
    
    describe('onModuleInit', () => {
        it('should call ensureUploadDirectory', async () => {
            // Arrange
            const spy = jest.spyOn(service as any, 'ensureUploadDirectory');
            
            // Act
            await service.onModuleInit();
            
            // Assert
            expect(spy).toHaveBeenCalled();
        });
    });
    
    describe('ensureUploadDirectory', () => {
        it('should create directory if it does not exist', async () => {
            // Act
            await service.testEnsureUploadDirectory();
            
            // Assert
            expect(fs.mkdir).toHaveBeenCalledWith(
                service.getMockUploadDir(), 
                { recursive: true }
            );
            expect(service['logger'].log).toHaveBeenCalled();
        });
        
        it('should throw error if mkdir fails', async () => {
            // Arrange
            const mockError = new Error('Failed to create directory');
            (fs.mkdir as jest.Mock).mockRejectedValueOnce(mockError);
            
            // Act & Assert
            await expect(service.testEnsureUploadDirectory()).rejects.toThrow(mockError);
            expect(service['logger'].error).toHaveBeenCalled();
        });
        
        it('should handle non-Error exceptions', async () => {
            // Arrange
            const nonError = 'Not an error object';
            (fs.mkdir as jest.Mock).mockRejectedValueOnce(nonError);
            
            // Act & Assert
            await expect(service.testEnsureUploadDirectory()).rejects.toBe(nonError);
            expect(service['logger'].error).toHaveBeenCalledWith(
                expect.stringContaining('Unknown error occurred')
            );
        });
    });
    
    describe('saveImage', () => {
        it('should save new image with generated filename', async () => {
            // Arrange 
            const expectedFilename = 'mocked-uuid.jpeg';
            
            // Act
            const result = await service.saveImage(mockBase64Image);
            
            // Assert
            expect(result).toBe(expectedFilename);
            expect(fs.writeFile).toHaveBeenCalledWith(
                `${service.getMockUploadDir()}/${expectedFilename}`,
                expect.any(Buffer)
            );
            expect(service['logger'].log).toHaveBeenCalled();
        });
        
        it('should update existing image keeping filename', async () => {
            // Arrange
            const existingImageId = 'existing-image.jpeg';
            
            // Act
            const result = await service.saveImage(mockBase64Image, existingImageId);
            
            // Assert
            expect(result).toBe(existingImageId);
            expect(fs.writeFile).toHaveBeenCalledWith(
                `${service.getMockUploadDir()}/${existingImageId}`,
                expect.any(Buffer)
            );
        });
        
        it('should correct file extension when saving', async () => {
            // Arrange
            const existingImageId = 'existing-image.png';
            const expectedFilename = 'existing-image.jpeg';
            
            // Act
            const result = await service.saveImage(mockBase64Image, existingImageId);
            
            // Assert
            expect(result).toBe(expectedFilename);
            expect(fs.writeFile).toHaveBeenCalledWith(
                `${service.getMockUploadDir()}/${expectedFilename}`,
                expect.any(Buffer)
            );
        });
        
        it('should add extension if none exists', async () => {
            // Arrange
            const existingImageId = 'existing-image';
            const expectedFilename = 'existing-image.jpeg';
            
            // Act
            const result = await service.saveImage(mockBase64Image, existingImageId);
            
            // Assert
            expect(result).toBe(expectedFilename);
            expect(fs.writeFile).toHaveBeenCalledWith(
                `${service.getMockUploadDir()}/${expectedFilename}`,
                expect.any(Buffer)
            );
        });
        
        it('should handle error when saving image fails', async () => {
            // Arrange
            const mockError = new Error('Failed to save');
            (fs.writeFile as jest.Mock).mockRejectedValueOnce(mockError);
            
            // Act & Assert
            await expect(service.saveImage(mockBase64Image)).rejects.toThrow(mockError);
            expect(service['logger'].error).toHaveBeenCalled();
        });
        
        it('should handle non-Error objects when saving fails', async () => {
            // Arrange
            const nonError = 'Not an error object';
            (fs.writeFile as jest.Mock).mockRejectedValueOnce(nonError);
            
            // Act & Assert
            await expect(service.saveImage(mockBase64Image)).rejects.toBe(nonError);
            expect(service['logger'].error).toHaveBeenCalledWith(
                expect.stringContaining('Unknown error occurred')
            );
        });
    });
    
    describe('deleteImage', () => {
        it('should delete image and log success', async () => {
            // Arrange
            const imageId = 'image-to-delete.jpeg';
            
            // Act
            await service.deleteImage(imageId);
            
            // Assert
            expect(fs.unlink).toHaveBeenCalledWith(
                `${service.getMockUploadDir()}/${imageId}`
            );
            expect(service['logger'].log).toHaveBeenCalledWith(
                `Image deleted successfully: ${imageId}`
            );
        });
        
        it('should do nothing if imageId is empty', async () => {
            // Act
            await service.deleteImage('');
            
            // Assert
            expect(fs.unlink).not.toHaveBeenCalled();
        });
        
        it('should log warning when file not found', async () => {
            // Arrange
            const imageId = 'non-existent.jpeg';
            const error = new Error('ENOENT') as NodeJS.ErrnoException;
            error.code = 'ENOENT';
            (fs.unlink as jest.Mock).mockRejectedValueOnce(error);
            
            // Act
            await service.deleteImage(imageId);
            
            // Assert
            expect(fs.unlink).toHaveBeenCalled();
            expect(service['logger'].warn).toHaveBeenCalledWith(
                `Image file not found for deletion: ${imageId}`
            );
        });
        
        it('should log error but not throw for other errors', async () => {
            // Arrange
            const imageId = 'permission-denied.jpeg';
            const error = new Error('Permission denied');
            (fs.unlink as jest.Mock).mockRejectedValueOnce(error);
            
            // Act
            await service.deleteImage(imageId);
            
            // Assert
            expect(fs.unlink).toHaveBeenCalled();
            expect(service['logger'].error).toHaveBeenCalledWith(
                `Failed to delete image: ${error.message}`
            );
        });
        
        it('should handle non-Error objects when deletion fails', async () => {
            // Arrange
            const imageId = 'weird-error.jpeg';
            const nonError = 'Not an error object';
            (fs.unlink as jest.Mock).mockRejectedValueOnce(nonError);
            
            // Act
            await service.deleteImage(imageId);
            
            // Assert
            expect(fs.unlink).toHaveBeenCalled();
            expect(service['logger'].error).toHaveBeenCalledWith(
                'Failed to delete image: Unknown error occurred'
            );
        });
    });
    
    describe('getImageUrl', () => {
        it('should return complete URL for an image', () => {
            // Arrange
            const imageId = 'test-image.jpeg';
            const expectedUrl = `${mockServerUrl}/uploads/images/${imageId}`;
            
            // Act
            const result = service.getImageUrl(imageId);
            
            // Assert
            expect(result).toBe(expectedUrl);
            expect(configService.get).toHaveBeenCalledWith('SERVER_URL');
        });
        
        it('should return empty string if imageId is empty', () => {
            // Act
            const result = service.getImageUrl('');
            
            // Assert
            expect(result).toBe('');
            expect(configService.get).not.toHaveBeenCalled();
        });
    });
    
    describe('ensureCorrectExtension', () => {
        it('should keep filename with correct extension', () => {
            // Act
            const result = service.testEnsureCorrectExtension('test.jpeg');
            
            // Assert
            expect(result).toBe('test.jpeg');
        });
        
        it('should handle uppercase extension', () => {
            // Act
            const result = service.testEnsureCorrectExtension('test.JPEG');
            
            // Assert
            expect(result).toBe('test.JPEG');
        });
        
        it('should replace wrong extension', () => {
            // Act
            const result = service.testEnsureCorrectExtension('test.png');
            
            // Assert
            expect(result).toBe('test.jpeg');
        });
        
        it('should add extension if missing', () => {
            // Act
            const result = service.testEnsureCorrectExtension('test');
            
            // Assert
            expect(result).toBe('test.jpeg');
        });
    });
});
