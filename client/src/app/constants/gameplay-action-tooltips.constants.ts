import { DisabledReason } from '@app/enums/gameplay.enum';

export const DISABLED_TOOLTIPS: Record<DisabledReason, string> = {
    [DisabledReason.NotYourTurn]: 'Attendez votre tour pour utiliser cette action',
    [DisabledReason.NoActionsRemaining]: 'Vous avez utilisé toutes vos actions pour ce tour',
    [DisabledReason.ActionInProgress]: 'Action en cours...',
    [DisabledReason.PlayerMoving]: "Impossible d'effectuer des actions pendant un déplacement",
    [DisabledReason.TurnTransition]: "Impossible d'effectuer des actions pendant la transition de tour",
    [DisabledReason.None]: '',
};
