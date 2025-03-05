import { GameSize } from '@common/enums/game-size.enum';

export interface GameInfo {
    size: GameSize;
    numberOfPlayers: number;
    activePlayerId: string;
}
