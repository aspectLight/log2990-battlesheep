import { GridCoordinateDto } from './board-event.dto';

export enum GameplayActionSocketEvent {
    AvailableActionsResponse = 'player:gameplay:actions:available',
    PerformAction = 'player:gameplay:actions:perform',
    AvailableActionsUpdated = 'player:gameplay:actions:updated',
    RequestAvailableActions = 'player:gameplay:actions:request',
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

export interface RequestAvailableActionsDto {
    readonly channelId: string;
}

export type GameplayActionSocketEventMap = {
    [GameplayActionSocketEvent.AvailableActionsResponse]: AvailableActionsResponseDto;
    [GameplayActionSocketEvent.PerformAction]: PerformActionRequestDto;
    [GameplayActionSocketEvent.AvailableActionsUpdated]: AvailableActionsUpdatedDto;
    [GameplayActionSocketEvent.RequestAvailableActions]: RequestAvailableActionsDto;
};
