import { CombatAction } from '@app/enums/combat.enum';
import { CombatActionType } from '@common/dtos/combat-event.dto';

export interface ActionResult {
    isSuccessful: boolean;
    actionTaken: CombatAction;
    isPlayerAction: boolean;
    actionType: CombatActionType;
}
