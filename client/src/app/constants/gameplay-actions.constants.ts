import { GameplayActionType } from '@common/dtos/gameplay-action.dto';

export const ACTION_LABELS: Record<GameplayActionType, string> = {
    [GameplayActionType.AttackPlayer]: 'Attaquer',
    [GameplayActionType.ToggleDoor]: 'Porte',
} as const;

export const DOOR_ACTION_LABELS = {
    open: 'Ouvrir la porte',
    close: 'Fermer la porte',
} as const;
