import { GameSize } from '@common/enums/game';

const SMALL_GAME_SIZE = 10;
const MEDIUM_GAME_SIZE = 15;
const LARGE_GAME_SIZE = 20;

export function convertGameSizeToNumber(size: GameSize): number {
    const sizeMap = new Map<GameSize, number>([
        [GameSize.SMALL_10x10, SMALL_GAME_SIZE],
        [GameSize.MEDIUM_15x15, MEDIUM_GAME_SIZE],
        [GameSize.LARGE_20x20, LARGE_GAME_SIZE],
    ]);

    return sizeMap.get(size) ?? SMALL_GAME_SIZE;
}
