import { GameplayActionType } from '@common/dtos/gameplay-action.dto';

export const ACTION_MATERIAL_ICONS: Record<GameplayActionType, string> = {
    [GameplayActionType.AttackPlayer]: 'gavel',
    [GameplayActionType.ToggleDoor]: 'lock_open',
};
