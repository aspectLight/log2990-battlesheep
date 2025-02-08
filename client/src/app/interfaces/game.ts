import { GameMode } from '@common/enums/game/game-mode.enum';
import { GameSize } from '@common/enums/game/game-size.enum';

export interface Game {
    size: GameSize;
    visibility: boolean;
    gameMode: GameMode;
    id: string;
    name: string;
    previewImageUrl: string;
    lastModified: string;
    description: string;
}
