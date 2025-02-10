import { GameSize } from '@common/enums/game/game-size.enum';

export function convertGameSizeToNumber(size: GameSize): number {
    switch (size) {
        case GameSize['10x10']:
            return 10;
        case GameSize['15x15']:
            return 15;
        case GameSize['20x20']:
            return 20;
        default:
            return 10;
    }
}
