import { GameMode } from '@app/shared/enums/game-mode.enum';
import { GameSize } from '@app/shared/enums/game-size.enum';
import { CanvasItem, CanvasTile } from './canvas.interface';

export interface GameEditionConfig {
    gameMode: GameMode;
    gameSize: GameSize;
    tiles?: CanvasTile[][];
    items?: CanvasItem[];
}
