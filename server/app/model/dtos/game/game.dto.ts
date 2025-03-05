import { ApiProperty } from '@nestjs/swagger';
import { IsString } from 'class-validator';

export class CreateGameDto {
    @ApiProperty()
    @IsString()
    readonly adminName: string;

    @ApiProperty()
    @IsString()
    readonly adminAvatar: string;
}

export class DisplayGameDto {
    @ApiProperty()
    @IsString()
    readonly adminName: string;

    @ApiProperty()
    @IsString()
    readonly adminAvatar: string;
}
