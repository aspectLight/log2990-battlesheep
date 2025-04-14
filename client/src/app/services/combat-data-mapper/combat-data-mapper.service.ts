import { Injectable } from '@angular/core';
import { DEFAULT_DICE_SIDES } from '@app/constants/journal-messages.constants';
import { DiceRolls } from '@app/interfaces/combat/dice.interface';
import { CombatActionCompletedEventDto } from '@common/dtos/combat-event.dto';

@Injectable({
    providedIn: 'root',
})
export class CombatDataMapperService {
    mapToDiceRolls(data: CombatActionCompletedEventDto): DiceRolls {
        return {
            attackerRoll: data.attackerRoll?.value ?? 0,
            defenderRoll: data.defenderRoll?.value ?? 0,

            attackerSides: data.attackerRoll?.sides ?? DEFAULT_DICE_SIDES,
            defenderSides: data.defenderRoll?.sides ?? DEFAULT_DICE_SIDES,

            attackerTotal: data.attackerTotal ?? 0,
            defenderTotal: data.defenderTotal ?? 0,

            attackerBase: (data.attackerTotal ?? 0) - (data.attackerRoll?.value ?? 0),
            defenderBase: (data.defenderTotal ?? 0) - (data.defenderRoll?.value ?? 0),
        };
    }
}
