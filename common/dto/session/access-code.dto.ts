import { ApiProperty } from '@nestjs/swagger';
import { IsNumber } from 'class-validator';

export class AccessCodeDto {
    @ApiProperty()
    @IsNumber()
    readonly code: number;
}
