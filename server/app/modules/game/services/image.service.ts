import { Injectable, Logger, OnModuleInit } from '@nestjs/common';
import { ConfigService } from '@nestjs/config';
import * as fs from 'fs';
import * as path from 'path';
import { v4 as uuidv4 } from 'uuid';

@Injectable()
export class ImageService implements OnModuleInit {
    private readonly uploadDir: string;
    private readonly logger = new Logger(ImageService.name);
    private readonly imageRoute = '/uploads/images';
    private readonly imageFormat = 'jpeg';

    constructor(private readonly configService: ConfigService) {
        const baseDir = path.resolve(process.cwd());
        this.uploadDir = path.join(baseDir, 'uploads', 'images');
    }

    async onModuleInit(): Promise<void> {
        await this.ensureUploadDirectory();
    }

    async saveImage(base64Image: string, existingImageId?: string): Promise<string> {
        try {
            const base64Data = base64Image.replace(/^data:image\/\w+;base64,/, '');
            const buffer = Buffer.from(base64Data, 'base64');
            const filename = existingImageId ?? `${uuidv4()}.${this.imageFormat}`;

            const finalFilename = this.ensureCorrectExtension(filename);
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

    async deleteImage(imageId: string): Promise<void> {
        if (!imageId) return;

        try {
            const filepath = path.join(this.uploadDir, imageId);
            await fs.promises.unlink(filepath);
            this.logger.log(`Image deleted successfully: ${imageId}`);
        } catch (error: unknown) {
            if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
                this.logger.warn(`Image file not found for deletion: ${imageId}`);
            } else {
                const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
                this.logger.error(`Failed to delete image: ${errorMessage}`);
            }
        }
    }

    getImageUrl(imageId: string): string {
        if (!imageId) return '';
        const serverUrl = this.configService.get<string>('SERVER_URL');
        return `${serverUrl}${this.imageRoute}/${imageId}`;
    }

    private async ensureUploadDirectory(): Promise<void> {
        try {
            await fs.promises.access(this.uploadDir);
            this.logger.log(`Using upload directory: ${this.uploadDir}`);
        } catch (error: unknown) {
            if (error instanceof Error && 'code' in error && error.code === 'ENOENT') {
                try {
                    await fs.promises.mkdir(this.uploadDir, { recursive: true });
                    this.logger.log(`Created upload directory: ${this.uploadDir}`);
                } catch (mkdirError: unknown) {
                    const errorMessage = mkdirError instanceof Error ? mkdirError.message : 'Unknown error occurred';
                    this.logger.error(`Failed to create upload directory: ${errorMessage}`);
                    throw mkdirError;
                }
            } else {
                const errorMessage = error instanceof Error ? error.message : 'Unknown error occurred';
                this.logger.error(`Failed to access upload directory: ${errorMessage}`);
                throw error;
            }
        }
    }

    private ensureCorrectExtension(filename: string): string {
        const extension = `.${this.imageFormat}`;
        if (filename.toLowerCase().endsWith(extension)) {
            return filename;
        }

        const hasExtension = /\.\w+$/.test(filename);
        return hasExtension ? filename.replace(/\.\w+$/, extension) : `${filename}${extension}`;
    }
}
