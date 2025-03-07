import { GameInfoDisplay } from '@app/shared/interfaces/sprint2';
import { GameInfoDto, PlayerDto } from '@common/dto/events/game-state-events';

export class GameMapper {
    static toGameInfoDisplay(gameInfoDto: GameInfoDto, currentPlayer: PlayerDto, playerCount: number): GameInfoDisplay {
        return {
            size: gameInfoDto.size,
            numberOfPlayers: playerCount,
            currentPlayerName: currentPlayer.name,
        };
    }
}
