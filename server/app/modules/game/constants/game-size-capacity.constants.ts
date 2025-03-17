import { GameSize } from '@common/enums/game-size.enum';

export const GAME_SIZE_TO_MAX_PLAYERS: Record<GameSize, number> = {
    [GameSize.Small]: 2,
    [GameSize.Medium]: 4,
    [GameSize.Large]: 6,
};
