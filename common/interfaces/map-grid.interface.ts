export interface Position {
    row: number;
    col: number;
}

export type TileType = 'water' | 'ice' | 'grass' | 'wall' | 'closedDoor' | 'openedDoor';

export interface CanvasTile {
    type: TileType;
    position: Position;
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

export type BoardError = 'door problem' | 'not enough' | 'accessibility' | 'good' | 'title too long' | 'description too long';
export type BoardErrorsList = BoardError[];
