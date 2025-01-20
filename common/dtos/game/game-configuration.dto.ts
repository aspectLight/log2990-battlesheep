import { GameMode } from '../../enums/game/game-mode.enum';
import { GameSize } from '../../enums/game/game-size.enum';

export interface GameConfigurationDTO {
    size: GameSize;
    visibility: boolean;
    gameMode: GameMode;
}
