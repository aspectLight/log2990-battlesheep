import { PlayerInfoDto } from '@shared/interfaces/player/player-info-dto.interface';
import { GameInfoDto } from './game-info-dto.interface';

export interface GameStateDto {
    gameInfo?: GameInfoDto;
    players: PlayerInfoDto[];
    currentPlayerId?: string;
    timer: number;
    activePlayerCount: number;
    adminId: string;
}
