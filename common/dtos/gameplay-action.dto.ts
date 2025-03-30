/**
 * This file contains all interfaces, enums, and type mappings related to gameplay actions.
 * These are context-sensitive actions that a player can perform based on their surroundings,
 * such as interacting with doors, attacking nearby players, etc.
 */

import { GridCoordinateDto } from './board-event.dto';

export enum GameplayActionSocketEvent {
    AvailableActionsResponse = 'player:gameplay:actions:available',
    PerformAction = 'player:gameplay:actions:perform',
    AvailableActionsUpdated = 'player:gameplay:actions:updated',
}

export enum GameplayActionType {
    AttackPlayer = 'ATTACK_PLAYER',
    ToggleDoor = 'TOGGLE_DOOR',
}

export interface GameplayRequestActionDto {
    readonly type: GameplayActionType;
    readonly targetPosition: GridCoordinateDto;
}

export interface AvailableActionsResponseDto {
    readonly actions: GameplayRequestActionDto[];
}

export interface PerformActionRequestDto {
    readonly actionId: string;
    readonly channelId: string;
    readonly targetPosition: GridCoordinateDto;
    readonly actionType: GameplayActionType;
}

export interface AvailableActionsUpdatedDto {
    readonly channelId: string;
    readonly actions: GameplayRequestActionDto[];
}

export type GameplayActionSocketEventMap = {
    [GameplayActionSocketEvent.AvailableActionsResponse]: AvailableActionsResponseDto;
    [GameplayActionSocketEvent.PerformAction]: PerformActionRequestDto;
    [GameplayActionSocketEvent.AvailableActionsUpdated]: AvailableActionsUpdatedDto;
};
