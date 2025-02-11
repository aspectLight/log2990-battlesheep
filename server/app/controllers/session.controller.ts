import { SessionService } from '@app/services/session.service';
import { AccessCodeDto } from '@common/dto/session/access-code.dto';
import { Controller, Get } from '@nestjs/common';

@Controller('session')
export class SessionController {
    constructor(private readonly sessionService: SessionService) {}
    // READ
    @Get('access-code')
    async getAccessCode(): Promise<AccessCodeDto> {
        return this.sessionService.getAccessCode();
    }
}
