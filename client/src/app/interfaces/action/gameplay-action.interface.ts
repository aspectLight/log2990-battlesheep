import { GridCoordinate } from '@app/interfaces/core/coordinate.interface';
import { GameplayActionType } from '@common/dtos/gameplay-action.dto';

export interface BaseGameplayAction {
    readonly type: GameplayActionType;
    readonly targetPosition: GridCoordinate;
}

export interface GameplayAction extends BaseGameplayAction {}

export interface ActionParameters extends BaseGameplayAction {
    readonly playerId?: string;
    readonly channelId?: string;
}

export interface PerformActionRequest extends BaseGameplayAction {
    readonly actionId: string;
    readonly playerId: string;
    readonly channelId: string;
}
export interface ActionPanelDisplayConfig {
    icon: string;
    title: string;
    message?: string;
}
