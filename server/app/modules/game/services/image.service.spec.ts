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
  existsSync: jest.fn(),
  mkdirSync: jest.fn(),
  promises: {
    writeFile: jest.fn(),
    unlink: jest.fn(),
  }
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
    
    // Setup fs mock
    (fs.existsSync as jest.Mock).mockReturnValue(true);
    (fs.promises.writeFile as jest.Mock).mockResolvedValue(undefined);
    (fs.promises.unlink as jest.Mock).mockResolvedValue(undefined);
    (fs.mkdirSync as jest.Mock).mockImplementation(() => undefined);
    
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
    
    // Reset the mock implementations for test isolation
    jest.spyOn(console, 'log').mockImplementation(() => {});
    jest.spyOn(console, 'error').mockImplementation(() => {});
  });

  afterEach(() => {
    jest.clearAllMocks();
  });

  it('should be defined', () => {
    expect(service).toBeDefined();
  });
  
  describe('constructor', () => {
    it('should create upload directory if it does not exist', () => {
      // Arrange
      (fs.existsSync as jest.Mock).mockReturnValueOnce(false);
      
      // Act
      const newService = new ImageService(configService);
      
      // Assert
      expect(fs.existsSync).toHaveBeenCalledWith(mockUploadDir);
      expect(fs.mkdirSync).toHaveBeenCalledWith(mockUploadDir, { recursive: true });
    });
    
    it('should not create upload directory if it already exists', () => {
      // Arrange
      (fs.existsSync as jest.Mock).mockReturnValueOnce(true);
      
      // Act
      const newService = new ImageService(configService);
      
      // Assert
      expect(fs.existsSync).toHaveBeenCalledWith(mockUploadDir);
      expect(fs.mkdirSync).not.toHaveBeenCalled();
    });
    
    it('should throw an error if directory creation fails', () => {
      // Arrange
      (fs.existsSync as jest.Mock).mockReturnValueOnce(false);
      const mockError = new Error('Failed to create directory');
      (fs.mkdirSync as jest.Mock).mockImplementationOnce(() => {
        throw mockError;
      });
      
      // Act & Assert
      expect(() => new ImageService(configService)).toThrow('Failed to create directory');
    });
  });
  
  describe('saveImage', () => {
    it('should save a new image and return the filename', async () => {
      // Arrange
      const expectedFilename = 'mocked-uuid.jpeg';
      
      // Act
      const result = await service.saveImage(mockBase64Image);
      
      // Assert
      expect(fs.promises.writeFile).toHaveBeenCalledWith(
        `${mockUploadDir}/${expectedFilename}`,
        expect.any(Buffer)
      );
      expect(result).toBe(expectedFilename);
    });
    
    it('should update an existing image if imageId is provided', async () => {
      // Arrange
      const existingImageId = 'existing-image.jpeg';
      
      // Act
      const result = await service.saveImage(mockBase64Image, existingImageId);
      
      // Assert
      expect(fs.promises.writeFile).toHaveBeenCalledWith(
        `${mockUploadDir}/${existingImageId}`,
        expect.any(Buffer)
      );
      expect(result).toBe(existingImageId);
    });
    
    it('should ensure the correct extension is used', async () => {
      // Arrange
      const existingImageId = 'existing-image.png';
      const expectedFilename = 'existing-image.jpeg';
      
      // Act
      const result = await service.saveImage(mockBase64Image, existingImageId);
      
      // Assert
      expect(fs.promises.writeFile).toHaveBeenCalledWith(
        `${mockUploadDir}/${expectedFilename}`,
        expect.any(Buffer)
      );
      expect(result).toBe(expectedFilename);
    });
    
    it('should add extension if none exists', async () => {
      // Arrange
      const existingImageId = 'existing-image';
      const expectedFilename = 'existing-image.jpeg';
      
      // Act
      const result = await service.saveImage(mockBase64Image, existingImageId);
      
      // Assert
      expect(fs.promises.writeFile).toHaveBeenCalledWith(
        `${mockUploadDir}/${expectedFilename}`,
        expect.any(Buffer)
      );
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
    it('should delete an image if it exists', async () => {
      // Arrange
      const imageId = 'image-to-delete.jpeg';
      (fs.existsSync as jest.Mock).mockReturnValueOnce(true);
      
      // Act
      await service.deleteImage(imageId);
      
      // Assert
      expect(fs.existsSync).toHaveBeenCalledWith(`${mockUploadDir}/${imageId}`);
      expect(fs.promises.unlink).toHaveBeenCalledWith(`${mockUploadDir}/${imageId}`);
    });
    
    it('should not delete an image if it does not exist', async () => {
      // Arrange
      const imageId = 'non-existent-image.jpeg';
      (fs.existsSync as jest.Mock).mockReturnValueOnce(false);
      
      // Act
      await service.deleteImage(imageId);
      
      // Assert
      expect(fs.existsSync).toHaveBeenCalledWith(`${mockUploadDir}/${imageId}`);
      expect(fs.promises.unlink).not.toHaveBeenCalled();
    });
    
    it('should do nothing if imageId is empty', async () => {
      // Arrange
      const imageId = '';
      
      // Act
      await service.deleteImage(imageId);
      
      // Reset call counts for this specific test
      jest.clearAllMocks();
      
      // Call the method with empty imageId
      await service.deleteImage(imageId);
      
      // Assert
      expect(fs.existsSync).not.toHaveBeenCalled();
      expect(fs.promises.unlink).not.toHaveBeenCalled();
    });
    
    it('should not throw if deletion fails', async () => {
      // Arrange
      const imageId = 'image-to-delete.jpeg';
      (fs.existsSync as jest.Mock).mockReturnValueOnce(true);
      const mockError = new Error('Failed to delete image');
      (fs.promises.unlink as jest.Mock).mockRejectedValueOnce(mockError);
      
      // Act & Assert
      await expect(service.deleteImage(imageId)).resolves.not.toThrow();
      expect(fs.existsSync).toHaveBeenCalledWith(`${mockUploadDir}/${imageId}`);
      expect(fs.promises.unlink).toHaveBeenCalledWith(`${mockUploadDir}/${imageId}`);
    });
    
    it('should handle a non-error unknown error when deleting image', async () => {
      // Arrange
      const imageId = 'image-to-delete.jpeg';
      (fs.existsSync as jest.Mock).mockReturnValueOnce(true);
      const nonError = 'Not an error instance';
      (fs.promises.unlink as jest.Mock).mockRejectedValueOnce(nonError);
      
      // Act
      await service.deleteImage(imageId);
      
      // Assert
      expect(fs.existsSync).toHaveBeenCalledWith(`${mockUploadDir}/${imageId}`);
      expect(fs.promises.unlink).toHaveBeenCalledWith(`${mockUploadDir}/${imageId}`);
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
  
  describe('ensureCorrectExtension', () => {
    it('should return the filename if it already has the correct extension', () => {
      // Arrange - using private method, we'll test through saveImage
      const imageId = 'test-image.jpeg';
      
      // Act
      service.saveImage(mockBase64Image, imageId);
      
      // Assert
      expect(fs.promises.writeFile).toHaveBeenCalledWith(
        `${mockUploadDir}/${imageId}`,
        expect.any(Buffer)
      );
    });
    
    it('should replace extension if filename has a different extension', async () => {
      // Arrange - using private method, we'll test through saveImage
      const imageId = 'test-image.png';
      const expectedFilename = 'test-image.jpeg';
      
      // Act
      await service.saveImage(mockBase64Image, imageId);
      
      // Assert
      expect(fs.promises.writeFile).toHaveBeenCalledWith(
        `${mockUploadDir}/${expectedFilename}`,
        expect.any(Buffer)
      );
    });
    
    it('should add extension if filename has no extension', async () => {
      // Arrange - using private method, we'll test through saveImage
      const imageId = 'test-image';
      const expectedFilename = 'test-image.jpeg';
      
      // Act
      await service.saveImage(mockBase64Image, imageId);
      
      // Assert
      expect(fs.promises.writeFile).toHaveBeenCalledWith(
        `${mockUploadDir}/${expectedFilename}`,
        expect.any(Buffer)
      );
    });
  });
  
  describe('ensureUploadDirectory', () => {
    it('should handle a non-error unknown error when creating directory', () => {
      // Arrange
      (fs.existsSync as jest.Mock).mockReturnValueOnce(false);
      const nonError = 'Not an error instance';
      (fs.mkdirSync as jest.Mock).mockImplementationOnce(() => {
        throw nonError;
      });
      
      // Act & Assert
      expect(() => new ImageService(configService)).toThrow(nonError);
    });
  });
}); 