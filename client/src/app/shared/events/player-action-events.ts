import { Position } from '@shared/interfaces/common/position.interface';

export const PLAYER_ACTION_EVENTS = {
    endTurn: 'player:endTurn',
    abandon: 'player:abandonGame',
    move: 'player:movement:move',
    toggleDoor: 'player:toggleDoor',
} as const;

export type PlayerActionEvent = (typeof PLAYER_ACTION_EVENTS)[keyof typeof PLAYER_ACTION_EVENTS];

export interface PlayerActionMovePayload {
    newPosition: Position;
}

export interface PlayerActionAttackPayload {
    targetId: string;
}

export interface PlayerActionToggleDoorPayload {
    position: Position;
}

export interface PlayerActionPayloadMap {
    [PLAYER_ACTION_EVENTS.endTurn]: void;
    [PLAYER_ACTION_EVENTS.abandon]: void;
    [PLAYER_ACTION_EVENTS.move]: PlayerActionMovePayload;
    [PLAYER_ACTION_EVENTS.toggleDoor]: PlayerActionToggleDoorPayload;
}
