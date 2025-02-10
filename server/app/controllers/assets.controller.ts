import { AssetsService } from '@app/services/assets.service';
import { Controller, Get } from '@nestjs/common';

@Controller('assets')
export class AssetsController {
    constructor(private readonly assetsService: AssetsService) {}

    @Get('avatars')
    async getAvatars(): Promise<string[]> {
        return this.assetsService.getAvatars();
    }
}
