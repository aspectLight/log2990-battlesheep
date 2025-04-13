import { CombatAction } from '@app/enums/combat.enum';
import { CombatActionType } from '@common/dtos/combat-event.dto';

export interface BaseActionResult {
    isSuccessful: boolean;
    actionType: CombatActionType;
}

export interface ActionResult extends BaseActionResult {
    actionTaken: CombatAction;
    isPlayerAction: boolean;
}
