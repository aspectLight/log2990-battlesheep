import { GameSize } from '@common/enums/game/game-size.enum';

export function convertGameSizeToNumber(size: GameSize): number {
    const sizeMap = new Map<GameSize, number>([
        [GameSize['10x10'], 10],
        [GameSize['15x15'], 15],
        [GameSize['20x20'], 20],
    ]);

    return sizeMap.get(size) ?? 10;
}
