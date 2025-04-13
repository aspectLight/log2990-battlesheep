import { GridCoordinate } from '@app/interfaces/core/coordinate.interface';
import { GameplayActionType } from '@common/dtos/gameplay-action.dto';

export interface BaseGameplayAction {
    readonly type: GameplayActionType;
    readonly targetPosition: GridCoordinate;
}

export interface GameplayAction extends BaseGameplayAction {}

export interface BaseActionIdentifiers {
    readonly playerId?: string;
    readonly channelId?: string;
}

export interface ActionParameters extends BaseGameplayAction, BaseActionIdentifiers {}

export interface PerformActionRequest extends BaseGameplayAction, BaseActionIdentifiers {
    readonly actionId: string;
    readonly playerId: string;
    readonly channelId: string;
}

export interface ActionPanelDisplayConfig {
    icon: string;
    title: string;
    message?: string;
}
