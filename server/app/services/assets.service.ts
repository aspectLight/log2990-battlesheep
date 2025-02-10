import { Injectable, InternalServerErrorException } from '@nestjs/common';
import { readdir } from 'fs/promises';
import { join } from 'path';

@Injectable()
export class AssetsService {
    private readonly baseUrl: string;

    constructor() {
        const host = process.env.HOST;
        const port = process.env.PORT;
        const assetsRoute = process.env.ASSETS_ROUTE;

        this.baseUrl = `${host}:${port}${assetsRoute}`;
    }

    async getAvatars(): Promise<string[]> {
        try {
            const avatarsPath = join(this.baseUrl, 'avatars');
            const files = await readdir(avatarsPath);
            return files.map((file) => `${avatarsPath}/${file}`);
        } catch (error) {
            throw new InternalServerErrorException('Failed to load avatars');
        }
    }
}
