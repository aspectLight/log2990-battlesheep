import { ACCESS_CODE_LENGTH } from '@app/shared/constants/session/session-service.constants';
import { ApiProperty } from '@nestjs/swagger';
import { IsString, Length } from 'class-validator';

export class JoinSessionDto {
    @ApiProperty()
    @IsString()
    @Length(ACCESS_CODE_LENGTH, ACCESS_CODE_LENGTH, { message: `Le code de session doit contenir ${ACCESS_CODE_LENGTH} chiffres` })
    readonly sessionId: string;

    @ApiProperty()
    @IsString()
    readonly playerName: string;

    @ApiProperty()
    @IsString()
    readonly playerAvatar: string;
}
