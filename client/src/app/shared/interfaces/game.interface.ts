import { GameMode } from '@shared/enums/game-mode.enum';
import { GameSize } from '@shared/enums/game-size.enum';
import { CanvasItem, CanvasTile } from '@shared/interfaces/canvas.interface';

export interface GameDto {
    id: string;
    mode: GameMode;
    size: GameSize;
    name: string;
    description: string;
    tiles: CanvasTile[][];
    items: CanvasItem[];
}

export interface CreateGameDto {
    mode: GameMode;
    size: GameSize;
    name: string;
    description: string;
    tiles: CanvasTile[][];
    items: CanvasItem[];
}
