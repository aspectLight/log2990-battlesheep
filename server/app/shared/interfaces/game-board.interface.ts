import { Item } from '@app/shared/interfaces/item.interface';
import { Tile } from '@app/shared/interfaces/tile.interface';

export interface BoardConfig {
    tiles: Tile[][];
    items: Item[];
}
