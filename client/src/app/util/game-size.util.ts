import { GameSize } from '@common/enums/game/game-size.enum';

const SMALL_GAME_SIZE = 10;
const MEDIUM_GAME_SIZE = 15;
const LARGE_GAME_SIZE = 20;

export function convertGameSizeToNumber(size: GameSize): number {
    const sizeMap = new Map<GameSize, number>([
        [GameSize['10x10'], SMALL_GAME_SIZE],
        [GameSize['15x15'], MEDIUM_GAME_SIZE],
        [GameSize['20x20'], LARGE_GAME_SIZE],
    ]);

    return sizeMap.get(size) ?? SMALL_GAME_SIZE;
}
