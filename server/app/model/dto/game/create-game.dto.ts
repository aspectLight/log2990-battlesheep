import { GameMode } from '@common/enums/game/game-mode.enum';
import { GameSize } from '@common/enums/game/game-size.enum';
import { ApiProperty } from '@nestjs/swagger';
import { IsEnum, IsString } from 'class-validator';

export class CreateGameDto {
    @ApiProperty()
    @IsString()
    readonly name: string;

    @ApiProperty()
    @IsEnum(GameMode)
    readonly mode: GameMode;

    @ApiProperty()
    @IsEnum(GameSize)
    readonly mapSize: GameSize;
}
