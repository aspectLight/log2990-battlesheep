import { PositionDto } from '@common/dto/shared/position.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { DiceType } from '@common/enums/dice-type.enum';
import { GameSize } from '@common/enums/game-size.enum';

export const GAME_STATE_EVENTS = {
    info: 'game:info',
    players: 'game:players',
    currentPlayer: 'game:currentPlayer',
    turnTimer: 'game:turnTimer',
    ended: 'game:ended',
    activePlayerCount: 'game:activePlayerCount',
    availablePositions: 'game:availablePositions',
} as const;

export const GAME_ACTION_EVENTS = {
    startGame: 'game:start',
} as const;

export interface GameInfoDto {
    readonly size: GameSize;
    readonly numberOfPlayers: number;
    readonly activePlayerId: string;
}

export interface GameStateDto {
    readonly gameInfo?: GameInfoDto;
    readonly timer: number;
    readonly activePlayerCount: number;
    readonly currentPlayerId?: string;
    readonly adminId: string;
}

interface PlayerIdentityDto {
    readonly id: string;
    readonly name: string;
    readonly avatar: Avatar;
}

interface PlayerAttributesDto {
    readonly attributes: Record<Attribute, number>;
    readonly maxAttributes: Record<Attribute, number>;
    readonly diceType: DiceType;
}

interface PlayerStatusDto {
    readonly movementPoints: number;
    readonly actionPoints: number;
    readonly combatsWon: number;
}

interface PlayerStateDto {
    readonly hasAbandoned: boolean;
}

export interface PlayerDto extends PlayerIdentityDto, PlayerAttributesDto, PlayerStatusDto, PlayerStateDto {
    readonly position: PositionDto;
}

export type GameStateEvent = (typeof GAME_STATE_EVENTS)[keyof typeof GAME_STATE_EVENTS];
export type GameActionEvent = (typeof GAME_ACTION_EVENTS)[keyof typeof GAME_ACTION_EVENTS];

export interface GameInfoResult {
    readonly size: GameSize;
    readonly numberOfPlayers: number;
    readonly activePlayerId: string;
}

export interface GamePlayersResult {
    readonly players: PlayerDto[];
}

export interface GameCurrentPlayerResult {
    readonly playerId: string;
}

export interface GameTurnTimerResult {
    readonly timeRemaining: number;
}

export interface GameActivePlayerCountResult {
    readonly count: number;
}

export interface GameAvailablePositionsResult {
    readonly positions: PositionDto[];
}

export interface GameResultMap {
    [GAME_STATE_EVENTS.info]: GameInfoResult;
    [GAME_STATE_EVENTS.players]: GamePlayersResult;
    [GAME_STATE_EVENTS.currentPlayer]: GameCurrentPlayerResult;
    [GAME_STATE_EVENTS.turnTimer]: GameTurnTimerResult;
    [GAME_STATE_EVENTS.ended]: void;
    [GAME_STATE_EVENTS.activePlayerCount]: GameActivePlayerCountResult;
    [GAME_STATE_EVENTS.availablePositions]: GameAvailablePositionsResult;
}
