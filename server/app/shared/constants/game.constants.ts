import { GameMode } from '@common/enums/game-mode.enum';
import { GameSize } from '@common/enums/game-size.enum';
import { ItemType } from '@common/enums/item.enum';
import { DoorState, TileType } from '@common/enums/tile.enum';

export const MONGO_DUPLICATE_KEY_ERROR = 11000;

export const MAP_SIZES = {
    [GameSize.Small]: 10,
    [GameSize.Medium]: 15,
    [GameSize.Large]: 20,
} as const;

export const PATTERN_INTERVALS = {
    door: 3,
    wall: 4,
} as const;

export const MOCK_TILES_PATTERN = (size: number) =>
    Array(size)
        .fill(null)
        .map((_, row) =>
            Array(size)
                .fill(null)
                .map((__, col) => {
                    const position = { row, col };
                    if (row === 0 || row === size - 1 || col === 0 || col === size - 1) {
                        return { type: TileType.Wall, position };
                    }
                    if (row % PATTERN_INTERVALS.door === 0 && col % PATTERN_INTERVALS.door === 0) {
                        return { type: TileType.Door, doorState: DoorState.Closed, position };
                    }
                    if (row % PATTERN_INTERVALS.wall === 0 || col % PATTERN_INTERVALS.wall === 0) {
                        return { type: TileType.Wall, position };
                    }
                    return { type: TileType.Door, doorState: DoorState.Open, position };
                }),
        );

export const MOCK_GAME_EXAMPLE = {
    mode: GameMode.Classic,
    size: GameSize.Medium,
    name: 'Dungeon Adventure',
    description: 'A challenging dungeon with traps and treasures',
    mapImageUrl: '/api/games/maps/dungeon-adventure.png',
    tiles: MOCK_TILES_PATTERN(MAP_SIZES[GameSize.Medium]),
    items: [
        { type: ItemType.SpawnPoint, position: { row: 1, col: 1 } },
        { type: ItemType.SpawnPoint, position: { row: 8, col: 8 } },
        { type: ItemType.Potion, position: { row: 3, col: 3 } },
    ],
} as const;
