import { Item, Tile } from '@app/model/database/game.schema';

export interface BoardConfig {
    tiles: Tile[][];
    items: Item[];
}
