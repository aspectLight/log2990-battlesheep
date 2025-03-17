/**
 * GameSizeConverter provides a way to convert game size enums to their numeric values.
 * We implemented this as a separate class to make our application more extensible,
 * allowing for future features like dynamic map sizes or custom game configurations.
 */
import { GameSize } from '@common/enums/game-size.enum';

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
