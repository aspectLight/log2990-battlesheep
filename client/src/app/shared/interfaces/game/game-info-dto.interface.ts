import { GameSize } from '@common/enums/game-size.enum';

export interface GameInfoDto {
    size: GameSize;
    numberOfPlayers: number;
    activePlayerId: string;
}
