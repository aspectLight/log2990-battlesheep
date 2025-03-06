import { Player } from '@app/services/gameplay/game-player.service';
import { GameInfoDto } from '@app/shared/interfaces/game/game-info-dto.interface';
import { GameInfoDisplay, OpponentInfoDisplay, PlayerDto, PlayerInfoDisplay } from '@shared/interfaces/player/player-info-dto.interface';

export class PlayerMapper {
    static toPlayer(playerDto: PlayerDto): Player {
        return {
            id: playerDto.id,
            name: playerDto.name,
            avatar: playerDto.avatar,
            position: playerDto.position,
        };
    }

    static toPlayerInfoDisplay(playerDto: PlayerDto): PlayerInfoDisplay {
        return {
            name: playerDto.name,
            avatar: playerDto.avatar,
            attributes: playerDto.attributes,
            maxAttributes: playerDto.maxAttributes,
            diceType: playerDto.diceType,
            movementPoints: playerDto.movementPoints,
            actionPoints: playerDto.actionPoints,
        };
    }

    static toOpponentInfoDisplay(playerDto: PlayerDto): OpponentInfoDisplay {
        return {
            id: playerDto.id,
            name: playerDto.name,
            combatsWon: playerDto.combatsWon,
            hasAbandoned: playerDto.hasAbandoned,
        };
    }

    static toGameInfoDisplay(gameInfoDto: GameInfoDto, currentPlayer: PlayerDto, playerCount: number): GameInfoDisplay {
        return {
            size: gameInfoDto.size,
            numberOfPlayers: playerCount,
            currentPlayerName: currentPlayer.name,
        };
    }
}
