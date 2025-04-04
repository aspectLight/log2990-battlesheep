import { GameplayActionType } from '@common/dtos/gameplay-action.dto';

export const ACTION_ICONS: Record<GameplayActionType, string> = {
    [GameplayActionType.AttackPlayer]: '⚔️',
    [GameplayActionType.ToggleDoor]: '🚪',
};
