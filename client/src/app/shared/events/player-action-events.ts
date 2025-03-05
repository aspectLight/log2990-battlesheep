import { Position } from '@shared/interfaces/common/position.interface';

export const PLAYER_ACTION_EVENTS = {
    endTurn: 'player:endTurn',
    perform: 'player:performAction',
    abandon: 'player:abandonGame',
    leaveRoom: 'player:leaveRoom',
    move: 'player:movement:move',
    attack: 'player:combat:attack',
    escape: 'player:combat:escape',
} as const;

export type PlayerActionEvent = (typeof PLAYER_ACTION_EVENTS)[keyof typeof PLAYER_ACTION_EVENTS];

export const COMBAT_ACTION_TYPES = {
    attack: 'attack',
    escape: 'escape',
} as const;

export type CombatActionType = (typeof COMBAT_ACTION_TYPES)[keyof typeof COMBAT_ACTION_TYPES];

export interface MovementActionPayload {
    position: Position;
}

export interface CombatActionPayload {
    actionType: CombatActionType;
}

export interface PlayerActionPayloadMap {
    [PLAYER_ACTION_EVENTS.endTurn]: void;
    [PLAYER_ACTION_EVENTS.perform]: void;
    [PLAYER_ACTION_EVENTS.abandon]: void;
    [PLAYER_ACTION_EVENTS.leaveRoom]: void;
    [PLAYER_ACTION_EVENTS.move]: MovementActionPayload;
    [PLAYER_ACTION_EVENTS.attack]: CombatActionPayload;
    [PLAYER_ACTION_EVENTS.escape]: CombatActionPayload;
}
