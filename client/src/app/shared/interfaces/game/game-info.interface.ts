import { GameSize } from '@common/enums/game-size.enum';

/**
 * Basic game information
 */
export interface GameInfoDto {
    size: GameSize;
    numberOfPlayers: number;
    activePlayerId: string;
}
