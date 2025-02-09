import { GameMode } from '../enums/game/game-mode.enum';
import { GameSize } from '../enums/game/game-size.enum';

export interface GameDisplayDto {
    size: GameSize;
    visibility: boolean;
    gameMode: GameMode;
    id: string;
    name: string;
    previewImageUrl: string;
    lastModified: string;
    description: string;
}
