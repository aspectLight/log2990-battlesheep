import { CombatAbandonmentRole, CombatEvasionRole, CombatVictoryRole, JournalEventType } from '@app/enums/journal.enum';
import { CombatEndReasonType } from '@common/dtos/combat-event.dto';

export interface JournalEntry {
    timestamp: Date;
    type: JournalEventType;
    message: string;
}

export interface DiceRolls {
    attackerRoll: number;
    defenderRoll: number;
    attackerBase: number;
    defenderBase: number;
    attackerTotal: number;
    defenderTotal: number;
    attackerSides: number;
    defenderSides: number;
}

export interface CombatMessageParams {
    attackRoll: number;
    defenseRoll: number;
    attackBase: number;
    defenseBase: number;
    attackSides: number;
    defenseSides: number;
}

export interface AttackDetails {
    attackBase: number;
    attackRoll: number;
    attackSides: number;
    defenseBase: number;
    defenseRoll: number;
    defenseSides: number;
    isSuccess: boolean;
}

export interface VictoryMessageHandlers {
    [CombatVictoryRole.Winner]: string;
    [CombatVictoryRole.Loser]: (winnerId: string) => string;
    [CombatVictoryRole.Observer]: (attackerId: string, defenderId: string, winnerId: string) => string;
}

export interface EvasionMessageHandlers {
    [CombatEvasionRole.Evader]: (otherPlayerId: string) => string;
    [CombatEvasionRole.Attacker]: (evaderId: string) => string;
    [CombatEvasionRole.Observer]: (attackerId: string, defenderId: string, evaderId: string) => string;
}

export interface AbandonmentMessageHandlers {
    [CombatAbandonmentRole.Abandoned]: (loserId: string) => string;
    [CombatAbandonmentRole.Abandoner]: (winnerId: string) => string;
    [CombatAbandonmentRole.Observer]: (attackerId: string, defenderId: string, loserId: string) => string;
}

export interface CombatEndMessageHandlers {
    [CombatEndReasonType.PlayerVictory]: () => string;
    [CombatEndReasonType.PlayerEvasion]: () => string;
    [CombatEndReasonType.PlayerAbandonment]: () => string;
    default: () => string;
}
