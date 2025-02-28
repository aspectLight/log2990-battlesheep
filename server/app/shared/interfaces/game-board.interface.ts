import { GameMode } from '@app/shared/enums/game-mode.enum';
import { GameSize } from '@app/shared/enums/game-size.enum';
import { Item } from '@app/shared/interfaces/item.interface';
import { Tile } from '@app/shared/interfaces/tile.interface';

export interface BoardConfig {
    gameMode: GameMode;
    gameSize: GameSize;
    tiles: Tile[][];
    items: Item[];
}
