import { GameSize } from '@common/enums/game/game-size.enum';
import { GameMode } from '../../../../common/enums/game/game-mode.enum';

export interface Position {
    row: number;
    col: number;
}

export type TileType = 'water' | 'grass' | 'wall' | 'sand';
export interface CanvasTile {
    type: TileType;
    position: Position;
}

export type ItemType = 'potion' | 'trap' | 'switch' | 'gate' | 'booster' | 'spawnPoint' | 'bone' | 'earthquake' | 'flag';
export interface CanvasItem {
    position: Position;
    type: ItemType;
}

export interface BoardGrid {
    tiles: CanvasTile[][];
    items: CanvasItem[];
    size: GameSize;
    mode: GameMode;
}

export const DefaultTileType: TileType = 'water';

export interface DraggableItem {
    name: string;
    type: ItemType;
    stock: number;
}

export const TILE_IMAGES: Record<TileType, string> = {
    water: 'assets/shared/images/tiles/water.png',
    grass: 'assets/shared/images/tiles/grass.png',
    wall: 'assets/shared/images/tiles/wall.png',
    sand: 'assets/shared/images/tiles/sand.png',
};

export const ITEM_IMAGES: Record<ItemType, string> = {
    potion: 'assets/shared/images/items/potion.png',
    trap: 'assets/shared/images/items/trap.png',
    switch: 'assets/shared/images/items/switch.png',
    gate: 'assets/shared/images/items/gate.png',
    booster: 'assets/shared/images/items/booster.png',
    spawnPoint: 'assets/shared/images/items/spawnPoint.png',
    bone: 'assets/shared/images/items/bone.png',
    earthquake: 'assets/shared/images/items/earthquake.png',
    flag: 'assets/shared/images/items/flag.png',
};

export const imageMapping: Record<ItemType, string> = {
    potion: 'assets/shared/images/items/potion.png',
    trap: 'assets/shared/images/items/trap.png',
    switch: 'assets/shared/images/items/switch.png',
    gate: 'assets/shared/images/items/gate.png',
    booster: 'assets/shared/images/items/booster.png',
    spawnPoint: 'assets/shared/images/items/spawnPoint.png',
    bone: 'assets/shared/images/items/bone.png',
    earthquake: 'assets/shared/images/items/earthquake.png',
    flag: 'assets/shared/images/items/flag.png',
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

export interface GridResetEvent {
    mode: GameMode;
    size: GameSize;
}

export const GRID_LINE_COLOR = '#ddd';
export const GRID_LINE_WIDTH = 1;

export const CANVAS_SIZE = 900;

export const DYNAMIC_ITEMS: DraggableItem[] = [
    { name: 'Potion', type: 'potion', stock: 1 },
    { name: 'Trap', type: 'trap', stock: 1 },
    { name: 'Switch', type: 'switch', stock: 1 },
    { name: 'Gate', type: 'gate', stock: 1 },
    { name: 'Booster', type: 'booster', stock: 1 },
    { name: 'Earthquake', type: 'earthquake', stock: 1 },
];

export const STATIC_ITEMS_BY_SIZE: Record<string, DraggableItem[]> = {
    '10x10': [
        { name: 'Bone', type: 'bone', stock: 2 },
        { name: 'SpawnPoint', type: 'spawnPoint', stock: 2 },
    ],
    '15x15': [
        { name: 'Bone', type: 'bone', stock: 4 },
        { name: 'SpawnPoint', type: 'spawnPoint', stock: 4 },
    ],
    '20x20': [
        { name: 'Bone', type: 'bone', stock: 6 },
        { name: 'SpawnPoint', type: 'spawnPoint', stock: 6 },
    ],
};

export const CTF_EXTRA_ITEM: DraggableItem = { name: 'Flag', type: 'flag', stock: 1 };

export const mockBoard: BoardGrid = {
    mode: GameMode.CAPTURE_THE_FLAG,
    tiles: [
        [
            { type: 'grass', position: { row: 0, col: 0 } },
            { type: 'water', position: { row: 0, col: 1 } },
            { type: 'sand', position: { row: 0, col: 2 } },
            { type: 'wall', position: { row: 0, col: 3 } },
            { type: 'grass', position: { row: 0, col: 4 } },
            { type: 'grass', position: { row: 0, col: 5 } },
            { type: 'water', position: { row: 0, col: 6 } },
            { type: 'wall', position: { row: 0, col: 7 } },
            { type: 'sand', position: { row: 0, col: 8 } },
            { type: 'grass', position: { row: 0, col: 9 } },
        ],
        [
            { type: 'water', position: { row: 1, col: 0 } },
            { type: 'sand', position: { row: 1, col: 1 } },
            { type: 'grass', position: { row: 1, col: 2 } },
            { type: 'wall', position: { row: 1, col: 3 } },
            { type: 'sand', position: { row: 1, col: 4 } },
            { type: 'water', position: { row: 1, col: 5 } },
            { type: 'grass', position: { row: 1, col: 6 } },
            { type: 'sand', position: { row: 1, col: 7 } },
            { type: 'wall', position: { row: 1, col: 8 } },
            { type: 'grass', position: { row: 1, col: 9 } },
        ],
        [
            { type: 'sand', position: { row: 2, col: 0 } },
            { type: 'wall', position: { row: 2, col: 1 } },
            { type: 'water', position: { row: 2, col: 2 } },
            { type: 'grass', position: { row: 2, col: 3 } },
            { type: 'sand', position: { row: 2, col: 4 } },
            { type: 'wall', position: { row: 2, col: 5 } },
            { type: 'water', position: { row: 2, col: 6 } },
            { type: 'sand', position: { row: 2, col: 7 } },
            { type: 'grass', position: { row: 2, col: 8 } },
            { type: 'wall', position: { row: 2, col: 9 } },
        ],
        [
            { type: 'grass', position: { row: 3, col: 0 } },
            { type: 'water', position: { row: 3, col: 1 } },
            { type: 'sand', position: { row: 3, col: 2 } },
            { type: 'wall', position: { row: 3, col: 3 } },
            { type: 'grass', position: { row: 3, col: 4 } },
            { type: 'sand', position: { row: 3, col: 5 } },
            { type: 'wall', position: { row: 3, col: 6 } },
            { type: 'water', position: { row: 3, col: 7 } },
            { type: 'grass', position: { row: 3, col: 8 } },
            { type: 'sand', position: { row: 3, col: 9 } },
        ],
        [
            { type: 'water', position: { row: 4, col: 0 } },
            { type: 'grass', position: { row: 4, col: 1 } },
            { type: 'sand', position: { row: 4, col: 2 } },
            { type: 'grass', position: { row: 4, col: 3 } },
            { type: 'wall', position: { row: 4, col: 4 } },
            { type: 'sand', position: { row: 4, col: 5 } },
            { type: 'water', position: { row: 4, col: 6 } },
            { type: 'grass', position: { row: 4, col: 7 } },
            { type: 'wall', position: { row: 4, col: 8 } },
            { type: 'sand', position: { row: 4, col: 9 } },
        ],
        [
            { type: 'sand', position: { row: 5, col: 0 } },
            { type: 'wall', position: { row: 5, col: 1 } },
            { type: 'grass', position: { row: 5, col: 2 } },
            { type: 'water', position: { row: 5, col: 3 } },
            { type: 'sand', position: { row: 5, col: 4 } },
            { type: 'grass', position: { row: 5, col: 5 } },
            { type: 'water', position: { row: 5, col: 6 } },
            { type: 'wall', position: { row: 5, col: 7 } },
            { type: 'sand', position: { row: 5, col: 8 } },
            { type: 'grass', position: { row: 5, col: 9 } },
        ],
        [
            { type: 'grass', position: { row: 6, col: 0 } },
            { type: 'sand', position: { row: 6, col: 1 } },
            { type: 'wall', position: { row: 6, col: 2 } },
            { type: 'grass', position: { row: 6, col: 3 } },
            { type: 'water', position: { row: 6, col: 4 } },
            { type: 'sand', position: { row: 6, col: 5 } },
            { type: 'grass', position: { row: 6, col: 6 } },
            { type: 'wall', position: { row: 6, col: 7 } },
            { type: 'water', position: { row: 6, col: 8 } },
            { type: 'sand', position: { row: 6, col: 9 } },
        ],
        [
            { type: 'wall', position: { row: 7, col: 0 } },
            { type: 'grass', position: { row: 7, col: 1 } },
            { type: 'water', position: { row: 7, col: 2 } },
            { type: 'sand', position: { row: 7, col: 3 } },
            { type: 'wall', position: { row: 7, col: 4 } },
            { type: 'grass', position: { row: 7, col: 5 } },
            { type: 'water', position: { row: 7, col: 6 } },
            { type: 'sand', position: { row: 7, col: 7 } },
            { type: 'wall', position: { row: 7, col: 8 } },
            { type: 'grass', position: { row: 7, col: 9 } },
        ],
        [
            { type: 'sand', position: { row: 8, col: 0 } },
            { type: 'grass', position: { row: 8, col: 1 } },
            { type: 'water', position: { row: 8, col: 2 } },
            { type: 'sand', position: { row: 8, col: 3 } },
            { type: 'grass', position: { row: 8, col: 4 } },
            { type: 'wall', position: { row: 8, col: 5 } },
            { type: 'water', position: { row: 8, col: 6 } },
            { type: 'sand', position: { row: 8, col: 7 } },
            { type: 'grass', position: { row: 8, col: 8 } },
            { type: 'wall', position: { row: 8, col: 9 } },
        ],
        [
            { type: 'wall', position: { row: 9, col: 0 } },
            { type: 'sand', position: { row: 9, col: 1 } },
            { type: 'grass', position: { row: 9, col: 2 } },
            { type: 'water', position: { row: 9, col: 3 } },
            { type: 'wall', position: { row: 9, col: 4 } },
            { type: 'sand', position: { row: 9, col: 5 } },
            { type: 'grass', position: { row: 9, col: 6 } },
            { type: 'water', position: { row: 9, col: 7 } },
            { type: 'wall', position: { row: 9, col: 8 } },
            { type: 'sand', position: { row: 9, col: 9 } },
        ],
    ],
    items: [
        { position: { row: 0, col: 1 }, type: 'potion' },
        { position: { row: 1, col: 2 }, type: 'flag' },
        { position: { row: 2, col: 0 }, type: 'bone' },
    ],
    size: GameSize.SMALL_10x10,
};
