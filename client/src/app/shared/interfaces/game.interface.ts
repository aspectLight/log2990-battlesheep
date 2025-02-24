import { GameMode } from '@shared/enums/game-mode.enum';
import { GameSize } from '@shared/enums/game-size.enum';
import { CanvasItem, CanvasTile } from '@shared/interfaces/canvas.interface';

// changed this after
export interface GameMap {
    tiles: CanvasTile[][];
    items: CanvasItem[];
}

export interface GameDto {
    mode: GameMode;
    mapSize: GameSize;
    map: GameMap;
}
