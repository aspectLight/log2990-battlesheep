import { PositionDto } from '../shared/position.dto';

export const PLAYER_ACTION_EVENTS = {
    endTurn: 'player:endTurn',
    abandon: 'player:abandonGame',
    move: 'player:movement:move',
    getAvailablePositions: 'player:movement:getAvailablePositions',
} as const;

export type PlayerActionEvent = (typeof PLAYER_ACTION_EVENTS)[keyof typeof PLAYER_ACTION_EVENTS];

export interface PlayerMoveRequest {
    readonly newPosition: PositionDto;
}

export interface PlayerMoveResult {
    readonly success: boolean;
    readonly path?: PositionDto[];
    readonly availablePositions?: PositionDto[];
}

export interface AvailablePositionsRequest {
    readonly currentPosition: PositionDto;
}

export interface AvailablePositionsResult {
    readonly availablePositions: PositionDto[];
}

export interface PlayerActionRequestMap {
    [PLAYER_ACTION_EVENTS.endTurn]: void;
    [PLAYER_ACTION_EVENTS.abandon]: void;
    [PLAYER_ACTION_EVENTS.move]: PlayerMoveRequest;
    [PLAYER_ACTION_EVENTS.getAvailablePositions]: AvailablePositionsRequest;
}

export interface PlayerActionResultMap {
    [PLAYER_ACTION_EVENTS.endTurn]: boolean;
    [PLAYER_ACTION_EVENTS.abandon]: boolean;
    [PLAYER_ACTION_EVENTS.move]: PlayerMoveResult;
    [PLAYER_ACTION_EVENTS.getAvailablePositions]: AvailablePositionsResult;
}
