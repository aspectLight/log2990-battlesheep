export enum TileType {
    Water = 'water',
    Wall = 'wall',
    Ice = 'ice',
    Door = 'door',
    Grass = 'grass',
}

export enum DoorState {
    Open = 'open',
    Closed = 'closed',
}

export const TILE_PROPERTIES: Record<TileType, { isAccessible: boolean }> = {
    [TileType.Water]: { isAccessible: false },
    [TileType.Wall]: { isAccessible: false },
    [TileType.Ice]: { isAccessible: true },
    [TileType.Door]: { isAccessible: false },
    [TileType.Grass]: { isAccessible: true },
};
