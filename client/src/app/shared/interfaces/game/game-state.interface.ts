import { PlayerDto } from '../player/player-info-dto.interface';
import { GameInfoDto } from './game-info-dto.interface';

/**
 * Complete game state
 */
export interface GameStateDto {
    gameInfo: GameInfoDto | null;
    players: PlayerDto[];
    currentPlayerId: string | null;
    timer: number;
    activePlayerCount: number;
}
