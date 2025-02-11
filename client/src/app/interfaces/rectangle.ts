import { Door } from './door';
import { Items } from './items';
import { Position } from './position';
import { Tile } from './tile';

export interface Rectangle {
    id: number;
    position: Position;
    width: number;
    height: number;
    image: string;
    type: 'tile' | 'door' | 'item';
    inside: Tile | Door | Items;
}
