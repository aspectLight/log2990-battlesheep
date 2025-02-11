import { GameMode } from '@common/enums/game/game-mode.enum';
import { GameSize } from '@common/enums/game/game-size.enum';
import { GameVisibility } from '@common/enums/game/game-visibility.enum';
import { ApiProperty } from '@nestjs/swagger';
import { IsDate, IsEnum, IsMongoId, IsString } from 'class-validator';

export class DisplayGameDto {
    @ApiProperty()
    @IsMongoId()
    readonly id: string;

    @ApiProperty()
    @IsString()
    readonly name: string;

    @ApiProperty()
    @IsEnum(GameMode)
    readonly mode: GameMode;

    @ApiProperty()
    @IsEnum(GameSize)
    readonly mapSize: GameSize;

    @ApiProperty()
    @IsString()
    readonly description: string;

    @ApiProperty()
    @IsString()
    readonly mapImageUrl: string;

    @ApiProperty()
    @IsDate()
    readonly lastModified: Date;

    @ApiProperty()
    @IsEnum(GameVisibility)
    readonly visibility: GameVisibility;
}
