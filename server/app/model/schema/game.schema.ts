import { GameMode } from '@common/enums/game/game-mode.enum';
import { GameSize } from '@common/enums/game/game-size.enum';
import { ApiProperty } from '@nestjs/swagger';

export class Game {
    @ApiProperty({ example: '123456' })
    id: string;

    @ApiProperty({ example: 'Mon jeu' })
    name: string;

    @ApiProperty({ example: GameSize.LARGE_20x20 })
    size: GameSize;

    @ApiProperty({ example: GameMode.CAPTURE_THE_FLAG })
    mode: GameMode;

    @ApiProperty({ example: new Date() })
    lastModified: Date;

    @ApiProperty({ example: 'https://www.google.com' })
    previewImage: string;

    @ApiProperty({ example: true })
    isVisible: boolean;
}
