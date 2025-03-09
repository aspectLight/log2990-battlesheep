import { GameInfoDto, PlayerDto } from '@common/dto/events/game-state-events';
import { PositionDto } from '@common/dto/shared/position.dto';

export interface BoardState {
    readonly tiles: unknown[][];
    readonly items: unknown[];
    readonly size: number;
}

export interface GameState {
    readonly gameId: string;
    readonly gameInfo: GameInfoDto;
    readonly players: PlayerDto[];
    readonly currentPlayerId?: string;
    readonly adminId: string;
    readonly timer: number;
    readonly activePlayerCount: number;
    readonly availablePositions: Map<string, PositionDto[]>;
    readonly roomId: string;
}

export interface PlayerMove {
    readonly playerId: string;
    readonly newPosition: PositionDto;
    readonly path: PositionDto[];
}

export interface GameStateMap {
    [roomId: string]: GameState;
}
