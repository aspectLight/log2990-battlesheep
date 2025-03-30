import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { GameplayActionType } from '@common/dtos/gameplay-action.dto';

export interface AvailableAction {
    type: GameplayActionType;
    targetPosition: GridCoordinate;
}
