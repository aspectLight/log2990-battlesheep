import { PlayerInfoDto } from '@app/shared/interfaces/player/player-info-dto.interface';
import { GameSize } from '@common/enums/game-size.enum';

export const GAME_STATE_EVENTS = {
    info: 'game:info',
    players: 'game:players',
    currentPlayer: 'game:currentPlayer',
    turnTimer: 'game:turnTimer',
    ended: 'game:ended',
    activePlayerCount: 'game:activePlayerCount',
} as const;

export type GameStateEvent = (typeof GAME_STATE_EVENTS)[keyof typeof GAME_STATE_EVENTS];

export interface GameStateInfoPayload {
    size: GameSize;
    numberOfPlayers: number;
    activePlayerId: string;
}

export interface GameStatePlayersPayload {
    players: PlayerInfoDto[];
}

export interface GameStateCurrentPlayerPayload {
    playerId: string;
}

export interface GameStateTurnTimerPayload {
    timeRemaining: number;
}

export interface GameStateActivePlayerCountPayload {
    count: number;
}

export interface GameStatePayloadMap {
    [GAME_STATE_EVENTS.info]: GameStateInfoPayload;
    [GAME_STATE_EVENTS.players]: GameStatePlayersPayload;
    [GAME_STATE_EVENTS.currentPlayer]: GameStateCurrentPlayerPayload;
    [GAME_STATE_EVENTS.turnTimer]: GameStateTurnTimerPayload;
    [GAME_STATE_EVENTS.ended]: void;
    [GAME_STATE_EVENTS.activePlayerCount]: GameStateActivePlayerCountPayload;
}
