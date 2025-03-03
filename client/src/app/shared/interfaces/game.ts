import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { CanvasItem, CanvasTile } from './canvas.interface';

export interface Game {
    id: string;
    mode: GameMode;
    size: GameSize;
    name: string;
    description: string;
    tiles: CanvasTile[][];
    items: CanvasItem[];
}

export type CreateGame = Omit<Game, 'id'>;
