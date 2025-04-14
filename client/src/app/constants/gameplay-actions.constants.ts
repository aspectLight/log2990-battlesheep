import { ActionPanelState } from '@app/enums/gameplay.enum';
import { ActionPanelDisplayConfig } from '@app/interfaces/action/gameplay-action.interface';
import { GameplayActionType } from '@common/dtos/gameplay-action.dto';
import { DoorState } from '@common/enums/tile.enum';

export const ACTION_LABELS: Record<GameplayActionType, string> = {
    [GameplayActionType.AttackPlayer]: 'Attaquer',
    [GameplayActionType.ToggleDoor]: 'Porte',
} as const;

export const DOOR_ACTION_LABELS = {
    open: 'Ouvrir la porte',
    close: 'Fermer la porte',
} as const;

export const DOOR_STATE_ICONS: Record<DoorState, string> = {
    [DoorState.Open]: 'lock',
    [DoorState.Closed]: 'lock_open',
} as const;

export const ACTION_PANEL_CONFIG: Record<ActionPanelState, ActionPanelDisplayConfig> = {
    [ActionPanelState.PlayerMoving]: {
        icon: 'directions_run',
        title: 'Déplacement en cours',
        message: 'Les actions sont indisponibles pendant un déplacement',
    },
    [ActionPanelState.NotYourTurn]: {
        icon: 'hourglass_empty',
        title: "Ce n'est pas votre tour",
        message: 'Vous pourrez effectuer des actions lorsque ce sera votre tour',
    },
    [ActionPanelState.NoActionsRemaining]: {
        icon: 'block',
        title: '0 actions restantes',
        message: 'Vous avez utilisé toutes vos actions pour ce tour',
    },
    [ActionPanelState.ActionsAvailable]: {
        icon: 'check_circle',
        title: '',
    },
    [ActionPanelState.TurnTransition]: {
        icon: 'update',
        title: 'Transition de tour',
        message: 'Les actions sont indisponibles pendant la transition de tour',
    },
};
