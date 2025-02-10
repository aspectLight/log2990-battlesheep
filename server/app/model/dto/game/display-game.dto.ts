import { Game } from '@app/model/database/game.schema';
import { GameMode } from '@common/enums/game/game-mode.enum';
import { GameSize } from '@common/enums/game/game-size.enum';
import { ApiProperty } from '@nestjs/swagger';
import { IsDate, IsEnum, IsString } from 'class-validator';

export class DisplayGameDto {
    @ApiProperty()
    @IsString()
    readonly name: string;

    @ApiProperty()
    @IsEnum(GameSize)
    readonly mapSize: GameSize;

    @ApiProperty()
    @IsEnum(GameMode)
    readonly mode: GameMode;

    @ApiProperty()
    @IsString()
    readonly previewImage: string;

    @ApiProperty()
    @IsDate()
    readonly lastModified: Date;

    constructor(game: Game) {
        this.name = game.name;
        this.mapSize = game.mapSize;
        this.mode = game.mode;
        this.previewImage = game.previewImage;
        this.lastModified = game.lastModified;
    }
}
