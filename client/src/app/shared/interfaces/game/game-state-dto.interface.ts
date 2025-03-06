import { PlayerDto } from '@shared/interfaces/player/player-info-dto.interface';
import { GameInfoDto } from './game-info-dto.interface';

export interface GameSessionDto {
    gameInfo?: GameInfoDto;
    players: PlayerDto[];
    currentPlayerId?: string;
    timer: number;
    activePlayerCount: number;
    adminId: string;
}
