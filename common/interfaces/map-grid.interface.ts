export interface Position {
    row: number;
    col: number;
}

export type TileType = 'water' | 'grass' | 'wall' | 'ice' | 'closedDoor' | 'openedDoor';

export interface CanvasTile {
    type: TileType;
    position: Position;
    isTerrain?: boolean;
}

export type ItemType = 'potion' | 'trap' | 'switch' | 'gate' | 'booster' | 'spawnPoint' | 'bone' | 'earthquake' | 'flag';

export interface CanvasItem {
    position: Position;
    type: ItemType;
}

export class MapGrid {
    tiles: CanvasTile[][];
    items: CanvasItem[];
    isTerrain?: boolean;
}

export interface Position {
    row: number;
    col: number;
}

export type BoardError =
    | 'door problem'
    | 'not enough'
    | 'accessibility'
    | 'good'
    | 'title too long'
    | 'description too long'
    | 'title is required'
    | 'description is required'
    | 'flag is missing'
    | 'items missing'
    | 'spawnpoints missing'
    | 'door problem'
    | 'not enough terrain tiles';

export type BoardErrorsList = BoardError[];
