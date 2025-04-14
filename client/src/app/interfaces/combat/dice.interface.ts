export interface BaseDiceParameters {
    attackBase: number;
    defenseBase: number;
    attackSides: number;
    defenseSides: number;
}

export interface BaseCombatRoll extends BaseDiceParameters {}

export interface BaseRollResult extends BaseDiceParameters {
    attackRoll: number;
    defenseRoll: number;
}

export interface DiceRollsBase {
    attackerBase: number;
    defenderBase: number;
    attackerSides: number;
    defenderSides: number;
    attackerRoll: number;
    defenderRoll: number;
}

export interface DiceRolls extends DiceRollsBase {
    attackerTotal: number;
    defenderTotal: number;
}

export interface AttackDetails extends BaseRollResult {
    isSuccess: boolean;
}
