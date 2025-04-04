import { GameplayActionType } from '@common/dtos/gameplay-action.dto';

export interface GridCoordinate {
    readonly row: number;
    readonly col: number;
}

export interface GameplayAction {
    readonly type: GameplayActionType;
    readonly targetPosition: GridCoordinate;
}

export interface ActionParameters {
    readonly type: GameplayActionType;
    readonly targetPosition: GridCoordinate;
    readonly playerId?: string;
    readonly channelId?: string;
}

export interface PerformActionRequest {
    readonly actionId: string;
    readonly playerId: string;
    readonly channelId: string;
    readonly targetPosition: GridCoordinate;
    readonly actionType: GameplayActionType;
}
