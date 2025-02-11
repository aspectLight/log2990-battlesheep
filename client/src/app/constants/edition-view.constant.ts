import { GameSize } from '@common/enums/game/game-size.enum';

export interface Position {
    row: number;
    col: number;
}

export type BoardError =  'door problem' | 'not enough' | 'good' | 'accessibility'  | '';
export type BoardErrorsList = BoardError[];


export type TileType = 'water' | 'grass' | 'wall' | 'ice';
export interface CanvasTile {
    type: TileType;
    position: Position;
}

export type ItemType = 'bush' | 'mushroom' | 'door'; //previously bone
export interface CanvasItem {
    position: Position;
    type: ItemType;
}

export interface BoardGrid {
    tiles: CanvasTile[][];
    items: CanvasItem[];
    gridSize: GameSize;
}

export const DefaultTileType: TileType = 'water';

export const TILE_IMAGES: Record<TileType, string> = {
    water: 'assets/shared/images/tiles/water.png',
    grass: 'assets/shared/images/tiles/grass.png',
    wall: 'assets/shared/images/tiles/wall.png',
    ice: 'assets/shared/images/tiles/sand.png',
};

export const ITEM_IMAGES: Record<ItemType, string> = {
    bush: 'assets/shared/images/items/bush.png',
    mushroom: 'assets/shared/images/items/mushroom.png',
    door: 'assets/shared/images/items/bone.png',
};

export interface DraggableItem {
    name: string;
    type: ItemType;
    stock: number;
}

export const imageMapping: Record<ItemType, string> = {
    bush: 'assets/shared/images/items/bush.png',
    mushroom: 'assets/shared/images/items/mushroom.png',
    door: 'assets/shared/images/items/bone.png',
};

export enum DragState {
    Success = 'success',
    Failed = 'failed',
}

export enum DragDirection {
    ContainerToCanvas = 'component-to-canvas',
    CanvasToContainer = 'canvas-to-component',
}

export interface ItemDragEvent {
    state: DragState;
    type: ItemType;
}

export interface ItemDeletionEvent {
    type: ItemType;
}

export const GRID_LINE_COLOR = '#ddd';
export const GRID_LINE_WIDTH = 1;

export const CANVAS_SIZE = 900;

export const DRAGGABLE_ITEMS: DraggableItem[] = [
    { name: 'Bush', type: 'bush', stock: 0 },
    { name: 'Mushroom', type: 'mushroom', stock: 5 },
    { name: 'Door', type: 'door', stock: 5 },
];

export const mockBoard: BoardGrid = {
    tiles: [
        [
            { type: 'grass', position: { row: 0, col: 0 } },
            { type: 'water', position: { row: 0, col: 1 } },
            { type: 'ice', position: { row: 0, col: 2 } },
            { type: 'wall', position: { row: 0, col: 3 } },
            { type: 'grass', position: { row: 0, col: 4 } },
            { type: 'grass', position: { row: 0, col: 5 } },
            { type: 'water', position: { row: 0, col: 6 } },
            { type: 'wall', position: { row: 0, col: 7 } },
            { type: 'ice', position: { row: 0, col: 8 } },
            { type: 'grass', position: { row: 0, col: 9 } },
        ],
        [
            { type: 'water', position: { row: 1, col: 0 } },
            { type: 'ice', position: { row: 1, col: 1 } },
            { type: 'grass', position: { row: 1, col: 2 } },
            { type: 'wall', position: { row: 1, col: 3 } },
            { type: 'ice', position: { row: 1, col: 4 } },
            { type: 'water', position: { row: 1, col: 5 } },
            { type: 'grass', position: { row: 1, col: 6 } },
            { type: 'ice', position: { row: 1, col: 7 } },
            { type: 'wall', position: { row: 1, col: 8 } },
            { type: 'grass', position: { row: 1, col: 9 } },
        ],
        [
            { type: 'ice', position: { row: 2, col: 0 } },
            { type: 'wall', position: { row: 2, col: 1 } },
            { type: 'water', position: { row: 2, col: 2 } },
            { type: 'grass', position: { row: 2, col: 3 } },
            { type: 'ice', position: { row: 2, col: 4 } },
            { type: 'wall', position: { row: 2, col: 5 } },
            { type: 'water', position: { row: 2, col: 6 } },
            { type: 'ice', position: { row: 2, col: 7 } },
            { type: 'grass', position: { row: 2, col: 8 } },
            { type: 'wall', position: { row: 2, col: 9 } },
        ],
        [
            { type: 'grass', position: { row: 3, col: 0 } },
            { type: 'water', position: { row: 3, col: 1 } },
            { type: 'ice', position: { row: 3, col: 2 } },
            { type: 'wall', position: { row: 3, col: 3 } },
            { type: 'grass', position: { row: 3, col: 4 } },
            { type: 'ice', position: { row: 3, col: 5 } },
            { type: 'wall', position: { row: 3, col: 6 } },
            { type: 'water', position: { row: 3, col: 7 } },
            { type: 'grass', position: { row: 3, col: 8 } },
            { type: 'ice', position: { row: 3, col: 9 } },
        ],
        [
            { type: 'water', position: { row: 4, col: 0 } },
            { type: 'grass', position: { row: 4, col: 1 } },
            { type: 'ice', position: { row: 4, col: 2 } },
            { type: 'grass', position: { row: 4, col: 3 } },
            { type: 'wall', position: { row: 4, col: 4 } },
            { type: 'ice', position: { row: 4, col: 5 } },
            { type: 'water', position: { row: 4, col: 6 } },
            { type: 'grass', position: { row: 4, col: 7 } },
            { type: 'wall', position: { row: 4, col: 8 } },
            { type: 'ice', position: { row: 4, col: 9 } },
        ],
        [
            { type: 'ice', position: { row: 5, col: 0 } },
            { type: 'wall', position: { row: 5, col: 1 } },
            { type: 'grass', position: { row: 5, col: 2 } },
            { type: 'water', position: { row: 5, col: 3 } },
            { type: 'ice', position: { row: 5, col: 4 } },
            { type: 'grass', position: { row: 5, col: 5 } },
            { type: 'water', position: { row: 5, col: 6 } },
            { type: 'wall', position: { row: 5, col: 7 } },
            { type: 'ice', position: { row: 5, col: 8 } },
            { type: 'grass', position: { row: 5, col: 9 } },
        ],
        [
            { type: 'grass', position: { row: 6, col: 0 } },
            { type: 'ice', position: { row: 6, col: 1 } },
            { type: 'wall', position: { row: 6, col: 2 } },
            { type: 'grass', position: { row: 6, col: 3 } },
            { type: 'water', position: { row: 6, col: 4 } },
            { type: 'ice', position: { row: 6, col: 5 } },
            { type: 'grass', position: { row: 6, col: 6 } },
            { type: 'wall', position: { row: 6, col: 7 } },
            { type: 'water', position: { row: 6, col: 8 } },
            { type: 'ice', position: { row: 6, col: 9 } },
        ],
        [
            { type: 'wall', position: { row: 7, col: 0 } },
            { type: 'grass', position: { row: 7, col: 1 } },
            { type: 'water', position: { row: 7, col: 2 } },
            { type: 'ice', position: { row: 7, col: 3 } },
            { type: 'wall', position: { row: 7, col: 4 } },
            { type: 'grass', position: { row: 7, col: 5 } },
            { type: 'water', position: { row: 7, col: 6 } },
            { type: 'ice', position: { row: 7, col: 7 } },
            { type: 'wall', position: { row: 7, col: 8 } },
            { type: 'grass', position: { row: 7, col: 9 } },
        ],
        [
            { type: 'ice', position: { row: 8, col: 0 } },
            { type: 'grass', position: { row: 8, col: 1 } },
            { type: 'water', position: { row: 8, col: 2 } },
            { type: 'ice', position: { row: 8, col: 3 } },
            { type: 'grass', position: { row: 8, col: 4 } },
            { type: 'wall', position: { row: 8, col: 5 } },
            { type: 'water', position: { row: 8, col: 6 } },
            { type: 'ice', position: { row: 8, col: 7 } },
            { type: 'grass', position: { row: 8, col: 8 } },
            { type: 'wall', position: { row: 8, col: 9 } },
        ],
        [
            { type: 'wall', position: { row: 9, col: 0 } },
            { type: 'ice', position: { row: 9, col: 1 } },
            { type: 'grass', position: { row: 9, col: 2 } },
            { type: 'water', position: { row: 9, col: 3 } },
            { type: 'wall', position: { row: 9, col: 4 } },
            { type: 'ice', position: { row: 9, col: 5 } },
            { type: 'grass', position: { row: 9, col: 6 } },
            { type: 'water', position: { row: 9, col: 7 } },
            { type: 'wall', position: { row: 9, col: 8 } },
            { type: 'ice', position: { row: 9, col: 9 } },
        ],
    ],
    items: [
        { position: { row: 0, col: 1 }, type: 'bush' },
        { position: { row: 1, col: 2 }, type: 'mushroom' },
        { position: { row: 2, col: 0 }, type: 'door' },
    ],
    gridSize: GameSize['10x10'],
};
