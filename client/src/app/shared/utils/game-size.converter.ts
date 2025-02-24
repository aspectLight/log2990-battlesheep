import { GameSize } from '@app/shared/enums/game-size.enum';

export class GameSizeConverter {
    private static readonly sizeMap = {
        [GameSize.Small]: 10,
        [GameSize.Medium]: 15,
        [GameSize.Large]: 20,
    };

    static toNumber(size: GameSize): number {
        const gridSize = this.sizeMap[size];
        if (!gridSize) {
            throw new Error(`Invalid game size: ${size}`);
        }
        return gridSize;
    }
}
