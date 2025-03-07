import { PositionDto } from '../shared/position.dto';

export const PLAYER_ACTION_EVENTS = {
    endTurn: 'player:endTurn',
    abandon: 'player:abandonGame',
    move: 'player:movement:move',
} as const;

export type PlayerActionEvent = (typeof PLAYER_ACTION_EVENTS)[keyof typeof PLAYER_ACTION_EVENTS];

export interface PlayerMoveRequest {
    readonly newPosition: PositionDto;
}

export interface PlayerMoveResult {
    readonly success: boolean;
    readonly path?: PositionDto[];
}

export interface PlayerActionRequestMap {
    [PLAYER_ACTION_EVENTS.endTurn]: void;
    [PLAYER_ACTION_EVENTS.abandon]: void;
    [PLAYER_ACTION_EVENTS.move]: PlayerMoveRequest;
}

export interface PlayerActionResultMap {
    [PLAYER_ACTION_EVENTS.endTurn]: boolean;
    [PLAYER_ACTION_EVENTS.abandon]: boolean;
    [PLAYER_ACTION_EVENTS.move]: PlayerMoveResult;
}
