import { GameplayActionType } from '@common/dtos/gameplay-action.dto';

/**
 * Represents a position on the grid
 */
export interface GridCoordinate {
    readonly row: number;
    readonly col: number;
}

/**
 * Represents an action that can be performed by the player
 */
export interface GameplayAction {
    readonly type: GameplayActionType;
    readonly targetPosition: GridCoordinate;
}

/**
 * Parameters needed to perform an action
 */
export interface ActionParameters {
    readonly type: GameplayActionType;
    readonly targetPosition: GridCoordinate;
    readonly playerId?: string;
    readonly channelId?: string;
}

/**
 * Represents the response containing all available actions for a player
 */
export interface AvailableActionsResponse {
    readonly actions: GameplayAction[];
}

/**
 * Represents a request to perform an action
 */
export interface PerformActionRequest {
    readonly actionId: string;
    readonly playerId: string;
    readonly channelId: string;
    readonly targetPosition: GridCoordinate;
    readonly actionType: GameplayActionType;
}
