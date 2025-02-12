import { GameMode, GameSize } from '@common/enums/game';
import { MapGrid } from '@common/interfaces/map-grid.interface';


// Interfaces et types
export interface Position {
    row: number;
    col: number;
}

export type BoardError = 
    |'door problem' 
    | 'not enough terrain tiles' 
    | 'accessibility' 
    | 'good' 
    | 'title too long' 
    | 'description too long' 
    | 'spawnpoints missing' 
    | 'items missing'
    |'flag is missing'
    |'title is required'
    |'description is required';

export type BoardErrorsList = BoardError[];

export type TileType = 'water' | 'ice' | 'grass' | 'wall' | 'closedDoor' | 'openedDoor';
export interface CanvasTile {
    type: TileType;
    position: Position;
    isTerrain?: boolean; // Optionnel, true uniquement pour ice, grass, water
}

export type ItemType = 'potion' | 'trap' | 'switch' | 'gate' | 'booster' | 'spawnPoint' | 'bone' | 'earthquake' | 'flag';
export interface CanvasItem {
    position: Position;
    type: ItemType;
}

export const DefaultTileType: TileType = 'water';

export interface DraggableItem {
    name: string;
    type: ItemType;
    stock: number;
}

export const TILE_IMAGES: Record<TileType, string> = {
    water: 'assets/shared/images/tiles/water.png',
    ice: 'https://img.freepik.com/vecteurs-libre/illustration-texture-glace-realiste_23-2149280063.jpg?semt=ais_hybrid',
    grass: 'assets/shared/images/tiles/grass.png',
    wall: 'assets/shared/images/tiles/wall.png',
    closedDoor:
        'https://img.freepik.com/premium-vector/house-front-door-cartoon-vector-illustration-home-building-entrance-exterior-isolated-design_135595-11317.jpg',
    openedDoor: 'https://png.pngtree.com/png-vector/20190119/ourlarge/pngtree-cartoon-cartoon-door-fairy-tale-fairy-door-png-image_474684.jpg',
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

export const CANVAS_SIZE = 500;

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

export const mockMap: MapGrid = {
    tiles: [
      // Ligne 0
      [
        { type: 'grass', position: { row: 0, col: 0 }, isTerrain: true },
        { type: 'water', position: { row: 0, col: 1 }, isTerrain: true },
        { type: 'ice', position: { row: 0, col: 2 }, isTerrain: true },
        { type: 'wall', position: { row: 0, col: 3 } },
        { type: 'grass', position: { row: 0, col: 4 }, isTerrain: true },
        { type: 'grass', position: { row: 0, col: 5 }, isTerrain: true },
        { type: 'water', position: { row: 0, col: 6 }, isTerrain: true },
        { type: 'wall', position: { row: 0, col: 7 } },
        { type: 'ice', position: { row: 0, col: 8 }, isTerrain: true },
        { type: 'closedDoor', position: { row: 0, col: 9 } },
      ],
      // Ligne 1
      [
        { type: 'water', position: { row: 1, col: 0 }, isTerrain: true },
        { type: 'ice', position: { row: 1, col: 1 }, isTerrain: true },
        { type: 'grass', position: { row: 1, col: 2 }, isTerrain: true },
        { type: 'wall', position: { row: 1, col: 3 } },
        { type: 'ice', position: { row: 1, col: 4 }, isTerrain: true },
        { type: 'water', position: { row: 1, col: 5 }, isTerrain: true },
        { type: 'grass', position: { row: 1, col: 6 }, isTerrain: true },
        { type: 'ice', position: { row: 1, col: 7 }, isTerrain: true },
        { type: 'wall', position: { row: 1, col: 8 } },
        { type: 'grass', position: { row: 1, col: 9 }, isTerrain: true },
      ],
      // Ligne 2
      [
        { type: 'ice', position: { row: 2, col: 0 }, isTerrain: true },
        { type: 'wall', position: { row: 2, col: 1 } },
        { type: 'water', position: { row: 2, col: 2 }, isTerrain: true },
        { type: 'grass', position: { row: 2, col: 3 }, isTerrain: true },
        { type: 'ice', position: { row: 2, col: 4 }, isTerrain: true },
        { type: 'wall', position: { row: 2, col: 5 } },
        { type: 'water', position: { row: 2, col: 6 }, isTerrain: true },
        { type: 'ice', position: { row: 2, col: 7 }, isTerrain: true },
        { type: 'grass', position: { row: 2, col: 8 }, isTerrain: true },
        { type: 'wall', position: { row: 2, col: 9 } },
      ],
      // Ligne 3
      [
        { type: 'grass', position: { row: 3, col: 0 }, isTerrain: true },
        { type: 'water', position: { row: 3, col: 1 }, isTerrain: true },
        { type: 'ice', position: { row: 3, col: 2 }, isTerrain: true },
        { type: 'wall', position: { row: 3, col: 3 } },
        { type: 'grass', position: { row: 3, col: 4 }, isTerrain: true },
        { type: 'ice', position: { row: 3, col: 5 }, isTerrain: true },
        { type: 'wall', position: { row: 3, col: 6 } },
        { type: 'water', position: { row: 3, col: 7 }, isTerrain: true },
        { type: 'grass', position: { row: 3, col: 8 }, isTerrain: true },
        { type: 'ice', position: { row: 3, col: 9 }, isTerrain: true },
      ],
      // Ligne 4
      [
        { type: 'water', position: { row: 4, col: 0 }, isTerrain: true },
        { type: 'grass', position: { row: 4, col: 1 }, isTerrain: true },
        { type: 'ice', position: { row: 4, col: 2 }, isTerrain: true },
        { type: 'grass', position: { row: 4, col: 3 }, isTerrain: true },
        { type: 'wall', position: { row: 4, col: 4 } },
        { type: 'ice', position: { row: 4, col: 5 }, isTerrain: true },
        { type: 'water', position: { row: 4, col: 6 }, isTerrain: true },
        { type: 'grass', position: { row: 4, col: 7 }, isTerrain: true },
        { type: 'wall', position: { row: 4, col: 8 } },
        { type: 'ice', position: { row: 4, col: 9 }, isTerrain: true },
      ],
      // Ligne 5
      [
        { type: 'ice', position: { row: 5, col: 0 }, isTerrain: true },
        { type: 'wall', position: { row: 5, col: 1 } },
        { type: 'grass', position: { row: 5, col: 2 }, isTerrain: true },
        { type: 'water', position: { row: 5, col: 3 }, isTerrain: true },
        { type: 'ice', position: { row: 5, col: 4 }, isTerrain: true },
        { type: 'grass', position: { row: 5, col: 5 }, isTerrain: true },
        { type: 'water', position: { row: 5, col: 6 }, isTerrain: true },
        { type: 'wall', position: { row: 5, col: 7 } },
        { type: 'ice', position: { row: 5, col: 8 }, isTerrain: true },
        { type: 'grass', position: { row: 5, col: 9 }, isTerrain: true },
      ],
      // Ligne 6
      [
        { type: 'grass', position: { row: 6, col: 0 }, isTerrain: true },
        { type: 'ice', position: { row: 6, col: 1 }, isTerrain: true },
        { type: 'wall', position: { row: 6, col: 2 } },
        { type: 'grass', position: { row: 6, col: 3 }, isTerrain: true },
        { type: 'water', position: { row: 6, col: 4 }, isTerrain: true },
        { type: 'ice', position: { row: 6, col: 5 }, isTerrain: true },
        { type: 'grass', position: { row: 6, col: 6 }, isTerrain: true },
        { type: 'wall', position: { row: 6, col: 7 } },
        { type: 'water', position: { row: 6, col: 8 }, isTerrain: true },
        { type: 'ice', position: { row: 6, col: 9 }, isTerrain: true },
      ],
      // Ligne 7
      [
        { type: 'wall', position: { row: 7, col: 0 } },
        { type: 'grass', position: { row: 7, col: 1 }, isTerrain: true },
        { type: 'water', position: { row: 7, col: 2 }, isTerrain: true },
        { type: 'ice', position: { row: 7, col: 3 }, isTerrain: true },
        { type: 'wall', position: { row: 7, col: 4 } },
        { type: 'grass', position: { row: 7, col: 5 }, isTerrain: true },
        { type: 'water', position: { row: 7, col: 6 }, isTerrain: true },
        { type: 'ice', position: { row: 7, col: 7 }, isTerrain: true },
        { type: 'wall', position: { row: 7, col: 8 } },
        { type: 'grass', position: { row: 7, col: 9 }, isTerrain: true },
      ],
      // Ligne 8
      [
        { type: 'ice', position: { row: 8, col: 0 }, isTerrain: true },
        { type: 'grass', position: { row: 8, col: 1 }, isTerrain: true },
        { type: 'water', position: { row: 8, col: 2 }, isTerrain: true },
        { type: 'ice', position: { row: 8, col: 3 }, isTerrain: true },
        { type: 'grass', position: { row: 8, col: 4 }, isTerrain: true },
        { type: 'wall', position: { row: 8, col: 5 } },
        { type: 'water', position: { row: 8, col: 6 }, isTerrain: true },
        { type: 'ice', position: { row: 8, col: 7 }, isTerrain: true },
        { type: 'grass', position: { row: 8, col: 8 }, isTerrain: true },
        { type: 'wall', position: { row: 8, col: 9 } },
      ],
      // Ligne 9
      [
        { type: 'wall', position: { row: 9, col: 0 } },
        { type: 'ice', position: { row: 9, col: 1 }, isTerrain: true },
        { type: 'grass', position: { row: 9, col: 2 }, isTerrain: true },
        { type: 'water', position: { row: 9, col: 3 }, isTerrain: true },
        { type: 'wall', position: { row: 9, col: 4 } },
        { type: 'ice', position: { row: 9, col: 5 }, isTerrain: true },
        { type: 'grass', position: { row: 9, col: 6 }, isTerrain: true },
        { type: 'water', position: { row: 9, col: 7 }, isTerrain: true },
        { type: 'wall', position: { row: 9, col: 8 } },
        { type: 'ice', position: { row: 9, col: 9 }, isTerrain: true },
      ],
    ],
    items: [
      { position: { row: 0, col: 1 }, type: 'potion' },
      { position: { row: 1, col: 2 }, type: 'flag' },
      { position: { row: 2, col: 0 }, type: 'bone' },
    ],
  };

// export const mockBoard: BoardGrid = {
//     mode: GameMode.CAPTURE_THE_FLAG,
//     tiles: [
//         [
//             { type: 'grass', position: { row: 0, col: 0 }, isTerrain: true },
//             { type: 'water', position: { row: 0, col: 1 }, isTerrain: true },
//             { type: 'ice', position: { row: 0, col: 2 }, isTerrain: true },
//             { type: 'wall', position: { row: 0, col: 3 } },
//             { type: 'grass', position: { row: 0, col: 4 }, isTerrain: true },
//             { type: 'grass', position: { row: 0, col: 5 }, isTerrain: true },
//             { type: 'water', position: { row: 0, col: 6 }, isTerrain: true },
//             { type: 'wall', position: { row: 0, col: 7 } },
//             { type: 'ice', position: { row: 0, col: 8 }, isTerrain: true },
//             { type: 'closedDoor', position: { row: 0, col: 9 } },
//         ],
//         [
//             { type: 'water', position: { row: 1, col: 0 }, isTerrain: true },
//             { type: 'ice', position: { row: 1, col: 1 }, isTerrain: true },
//             { type: 'grass', position: { row: 1, col: 2 }, isTerrain: true },
//             { type: 'wall', position: { row: 1, col: 3 } },
//             { type: 'ice', position: { row: 1, col: 4 }, isTerrain: true },
//             { type: 'water', position: { row: 1, col: 5 }, isTerrain: true },
//             { type: 'grass', position: { row: 1, col: 6 }, isTerrain: true },
//             { type: 'ice', position: { row: 1, col: 7 }, isTerrain: true },
//             { type: 'wall', position: { row: 1, col: 8 } },
//             { type: 'grass', position: { row: 1, col: 9 }, isTerrain: true },
//         ],
//         [
//             { type: 'ice', position: { row: 2, col: 0 }, isTerrain: true },
//             { type: 'wall', position: { row: 2, col: 1 } },
//             { type: 'water', position: { row: 2, col: 2 }, isTerrain: true },
//             { type: 'grass', position: { row: 2, col: 3 }, isTerrain: true },
//             { type: 'ice', position: { row: 2, col: 4 }, isTerrain: true },
//             { type: 'wall', position: { row: 2, col: 5 } },
//             { type: 'water', position: { row: 2, col: 6 }, isTerrain: true },
//             { type: 'ice', position: { row: 2, col: 7 }, isTerrain: true },
//             { type: 'grass', position: { row: 2, col: 8 }, isTerrain: true },
//             { type: 'wall', position: { row: 2, col: 9 } },
//         ],
//         [
//             { type: 'grass', position: { row: 3, col: 0 }, isTerrain: true },
//             { type: 'water', position: { row: 3, col: 1 }, isTerrain: true },
//             { type: 'ice', position: { row: 3, col: 2 }, isTerrain: true },
//             { type: 'wall', position: { row: 3, col: 3 } },
//             { type: 'grass', position: { row: 3, col: 4 }, isTerrain: true },
//             { type: 'ice', position: { row: 3, col: 5 }, isTerrain: true },
//             { type: 'wall', position: { row: 3, col: 6 } },
//             { type: 'water', position: { row: 3, col: 7 }, isTerrain: true },
//             { type: 'grass', position: { row: 3, col: 8 }, isTerrain: true },
//             { type: 'ice', position: { row: 3, col: 9 }, isTerrain: true },
//         ],
//         [
//             { type: 'water', position: { row: 4, col: 0 }, isTerrain: true },
//             { type: 'grass', position: { row: 4, col: 1 }, isTerrain: true },
//             { type: 'ice', position: { row: 4, col: 2 }, isTerrain: true },
//             { type: 'grass', position: { row: 4, col: 3 }, isTerrain: true },
//             { type: 'wall', position: { row: 4, col: 4 } },
//             { type: 'ice', position: { row: 4, col: 5 }, isTerrain: true },
//             { type: 'water', position: { row: 4, col: 6 }, isTerrain: true },
//             { type: 'grass', position: { row: 4, col: 7 }, isTerrain: true },
//             { type: 'wall', position: { row: 4, col: 8 } },
//             { type: 'ice', position: { row: 4, col: 9 }, isTerrain: true },
//         ],
//         [
//             { type: 'ice', position: { row: 5, col: 0 }, isTerrain: true },
//             { type: 'wall', position: { row: 5, col: 1 } },
//             { type: 'grass', position: { row: 5, col: 2 }, isTerrain: true },
//             { type: 'water', position: { row: 5, col: 3 }, isTerrain: true },
//             { type: 'ice', position: { row: 5, col: 4 }, isTerrain: true },
//             { type: 'grass', position: { row: 5, col: 5 }, isTerrain: true },
//             { type: 'water', position: { row: 5, col: 6 }, isTerrain: true },
//             { type: 'wall', position: { row: 5, col: 7 } },
//             { type: 'ice', position: { row: 5, col: 8 }, isTerrain: true },
//             { type: 'grass', position: { row: 5, col: 9 }, isTerrain: true },
//         ],
//         [
//             { type: 'grass', position: { row: 6, col: 0 }, isTerrain: true },
//             { type: 'ice', position: { row: 6, col: 1 }, isTerrain: true },
//             { type: 'wall', position: { row: 6, col: 2 } },
//             { type: 'grass', position: { row: 6, col: 3 }, isTerrain: true },
//             { type: 'water', position: { row: 6, col: 4 }, isTerrain: true },
//             { type: 'ice', position: { row: 6, col: 5 }, isTerrain: true },
//             { type: 'grass', position: { row: 6, col: 6 }, isTerrain: true },
//             { type: 'wall', position: { row: 6, col: 7 } },
//             { type: 'water', position: { row: 6, col: 8 }, isTerrain: true },
//             { type: 'ice', position: { row: 6, col: 9 }, isTerrain: true },
//         ],
//         [
//             { type: 'wall', position: { row: 7, col: 0 } },
//             { type: 'grass', position: { row: 7, col: 1 }, isTerrain: true },
//             { type: 'water', position: { row: 7, col: 2 }, isTerrain: true },
//             { type: 'ice', position: { row: 7, col: 3 }, isTerrain: true },
//             { type: 'wall', position: { row: 7, col: 4 } },
//             { type: 'grass', position: { row: 7, col: 5 }, isTerrain: true },
//             { type: 'water', position: { row: 7, col: 6 }, isTerrain: true },
//             { type: 'ice', position: { row: 7, col: 7 }, isTerrain: true },
//             { type: 'wall', position: { row: 7, col: 8 } },
//             { type: 'grass', position: { row: 7, col: 9 }, isTerrain: true },
//         ],
//         [
//             { type: 'ice', position: { row: 8, col: 0 }, isTerrain: true },
//             { type: 'grass', position: { row: 8, col: 1 }, isTerrain: true },
//             { type: 'water', position: { row: 8, col: 2 }, isTerrain: true },
//             { type: 'ice', position: { row: 8, col: 3 }, isTerrain: true },
//             { type: 'grass', position: { row: 8, col: 4 }, isTerrain: true },
//             { type: 'wall', position: { row: 8, col: 5 } },
//             { type: 'water', position: { row: 8, col: 6 }, isTerrain: true },
//             { type: 'ice', position: { row: 8, col: 7 }, isTerrain: true },
//             { type: 'grass', position: { row: 8, col: 8 }, isTerrain: true },
//             { type: 'wall', position: { row: 8, col: 9 } },
//         ],
//         [
//             { type: 'wall', position: { row: 9, col: 0 } },
//             { type: 'ice', position: { row: 9, col: 1 }, isTerrain: true },
//             { type: 'grass', position: { row: 9, col: 2 }, isTerrain: true },
//             { type: 'water', position: { row: 9, col: 3 }, isTerrain: true },
//             { type: 'wall', position: { row: 9, col: 4 } },
//             { type: 'ice', position: { row: 9, col: 5 }, isTerrain: true },
//             { type: 'grass', position: { row: 9, col: 6 }, isTerrain: true },
//             { type: 'water', position: { row: 9, col: 7 }, isTerrain: true },
//             { type: 'wall', position: { row: 9, col: 8 } },
//             { type: 'ice', position: { row: 9, col: 9 }, isTerrain: true },
//         ],
//     ],
//     items: [
//         { position: { row: 0, col: 1 }, type: 'potion' },
//         { position: { row: 1, col: 2 }, type: 'flag' },
//         { position: { row: 2, col: 0 }, type: 'bone' },
//     ],
//     size: GameSize.SMALL_10x10,
// };
