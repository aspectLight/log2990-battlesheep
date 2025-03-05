import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class JoinSessionDto {
    @ApiProperty()
    @IsString()
    readonly sessionId: string;

    @ApiProperty()
    @IsString()
    readonly playerName: string;

    @ApiProperty()
    @IsString()
    readonly playerAvatar: string;
}
