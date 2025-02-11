import { GameSize } from '@common/enums/game/game-size.enum';

export function convertGameSizeToNumber(size: GameSize): number {
    const sizeMap = new Map<GameSize, number>([
        [GameSize.SMALL_10x10, 10],
        [GameSize.MEDIUM_15x15, 15],
        [GameSize.LARGE_20x20, 20],
    ]);

    return sizeMap.get(size) ?? 10;
}
