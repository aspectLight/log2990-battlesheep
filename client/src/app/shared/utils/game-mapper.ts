import { GameInfoDto } from '@app/shared/interfaces/game/game-info-dto.interface';
import { GameInfoDisplay, PlayerDto } from '@app/shared/interfaces/player/player-info-dto.interface';

export class GameMapper {
    static toGameInfoDisplay(gameInfoDto: GameInfoDto, currentPlayer: PlayerDto, playerCount: number): GameInfoDisplay {
        return {
            size: gameInfoDto.size,
            numberOfPlayers: playerCount,
            currentPlayerName: currentPlayer.name,
        };
    }
}
