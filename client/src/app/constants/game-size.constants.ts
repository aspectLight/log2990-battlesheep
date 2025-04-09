import { GameSize } from '@common/enums/game-size.enum';

export const GAME_SIZE_MAP: Record<GameSize, number> = {
    [GameSize.Small]: 10,
    [GameSize.Medium]: 15,
    [GameSize.Large]: 20,
};
