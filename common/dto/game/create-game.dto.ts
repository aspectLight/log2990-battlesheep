import { GameMode } from '@common/enums/game/game-mode.enum';
import { GameSize } from '@common/enums/game/game-size.enum';
import { MapGrid } from '@common/map-grid.class';
import { ApiProperty } from '@nestjs/swagger';
import { Type } from 'class-transformer';
import { IsEnum, IsObject, IsString, ValidateNested } from 'class-validator';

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

    @ApiProperty({ type: () => MapGrid })
    @IsObject()
    @ValidateNested()
    @Type(() => MapGrid)
    readonly map: MapGrid;

    @ApiProperty()
    @IsString()
    readonly description: string;

    @ApiProperty()
    @IsString()
    readonly mapImageUrl: string;
}
