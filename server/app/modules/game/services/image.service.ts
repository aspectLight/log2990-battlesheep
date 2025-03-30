import { Injectable, Logger } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';

/**
 * Service for handling image upload, storage, and retrieval operations
 * Manages game-related images with persistence to the filesystem
 */
@Injectable()
export class ImageService {
    private readonly uploadDir: string;
    private readonly logger = new Logger(ImageService.name);
    private readonly imageRoute = '/uploads/images';

    /**
     * Initializes the ImageService and ensures the upload directory exists
     *
     * @param configService The NestJS config service for retrieving application settings
     */
    constructor(private readonly configService: ConfigService) {
        const baseDir = path.resolve(process.cwd());
        this.uploadDir = path.join(baseDir, 'uploads', 'images');
        this.ensureUploadDirectory();
    }

    /**
     * Saves a base64-encoded image to the filesystem
     *
     * @param base64Image The base64-encoded image data to save
     * @param existingImageId Optional ID of an existing image to replace
     * @returns Promise with the filename/ID of the saved image
     * @throws Error if the image cannot be saved
     */
    async saveImage(base64Image: string, existingImageId?: string): Promise<string> {
        try {
            const base64Data = base64Image.replace(/^data:image\/\w+;base64,/, '');
            const buffer = Buffer.from(base64Data, 'base64');
            const filename = existingImageId ?? `${uuidv4()}.png`;

            const finalFilename = filename.endsWith('.png') ? filename : `${filename}.png`;
            const filepath = path.join(this.uploadDir, finalFilename);

            await fs.promises.writeFile(filepath, buffer);
            this.logger.log(`Image saved successfully: ${finalFilename} at ${filepath}`);

            return finalFilename;
        } catch (error: unknown) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
            this.logger.error(`Failed to save image: ${errorMessage}`);
            throw error;
        }
    }

    /**
     * Deletes an image from the filesystem by its ID
     *
     * @param imageId The ID/filename of the image to delete
     * @returns Promise that resolves when the operation is complete
     * No exception is thrown if the image doesn't exist or deletion fails
     */
    async deleteImage(imageId: string): Promise<void> {
        if (!imageId) return;

        try {
            const filepath = path.join(this.uploadDir, imageId);

            if (fs.existsSync(filepath)) {
                await fs.promises.unlink(filepath);
                this.logger.log(`Image deleted successfully: ${imageId}`);
            } else {
                this.logger.warn(`Image file not found for deletion: ${imageId}`);
            }
        } catch (error: unknown) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
            this.logger.error(`Failed to delete image: ${errorMessage}`);
        }
    }

    /**
     * Generates a full URL for accessing an image by its ID
     *
     * @param imageId The ID/filename of the image
     * @returns The complete URL to access the image, or empty string if imageId is falsy
     */
    getImageUrl(imageId: string): string {
        if (!imageId) return '';
        const serverUrl = this.configService.get<string>('SERVER_URL') ?? 'http://localhost:3000';
        return `${serverUrl}${this.imageRoute}/${imageId}`;
    }

    /**
     * Ensures that the upload directory exists, creating it if necessary
     *
     * @private
     * @throws Error if the directory cannot be created
     */
    private ensureUploadDirectory(): void {
        try {
            if (!fs.existsSync(this.uploadDir)) {
                fs.mkdirSync(this.uploadDir, { recursive: true });
                this.logger.log(`Created upload directory: ${this.uploadDir}`);
            }
            this.logger.log(`Using upload directory: ${this.uploadDir}`);
        } catch (error: unknown) {
            const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
            this.logger.error(`Failed to create upload directory: ${errorMessage}`);
            throw error;
        }
    }
}
