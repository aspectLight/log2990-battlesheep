import { GameVisibility } from '@common/enums/game/game-visibility.enum';
import { ApiProperty } from '@nestjs/swagger';
import { IsEnum } from 'class-validator';
import { BaseUpdateGameDto } from './base-update-game.dto';

export class UpdateGameVisibilityDto extends BaseUpdateGameDto {
    @ApiProperty()
    @IsEnum(GameVisibility)
    readonly visibility: GameVisibility;
}
