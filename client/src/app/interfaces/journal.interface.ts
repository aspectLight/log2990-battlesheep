import { CombatAbandonmentRole, CombatEvasionRole, CombatVictoryRole, JournalEventType } from '@app/enums/journal.enum';
import { MessageHandler, ObserverMessageHandler, PlayerToStringFn } from '@app/types/journal.type';
import { CombatEndReasonType } from '@common/dtos/combat-event.dto';
import { BaseMessageInfo } from './chat.interface';

export interface JournalEntry extends BaseMessageInfo {
    type: JournalEventType;
    message: string;
}

export interface BaseCombatRoll {
    attackBase: number;
    defenseBase: number;
    attackSides: number;
    defenseSides: number;
}

export interface BaseRollResult extends BaseCombatRoll {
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

export interface CombatMessageParams extends BaseRollResult {}

export interface AttackDetails extends BaseRollResult {
    isSuccess: boolean;
}
export interface VictoryMessageHandlers {
    [CombatVictoryRole.Winner]: string;
    [CombatVictoryRole.Loser]: PlayerToStringFn;
    [CombatVictoryRole.Observer]: ObserverMessageHandler;
}

export interface EvasionMessageHandlers {
    [CombatEvasionRole.Evader]: PlayerToStringFn;
    [CombatEvasionRole.Attacker]: PlayerToStringFn;
    [CombatEvasionRole.Observer]: ObserverMessageHandler;
}

export interface AbandonmentMessageHandlers {
    [CombatAbandonmentRole.Abandoned]: PlayerToStringFn;
    [CombatAbandonmentRole.Abandoner]: PlayerToStringFn;
    [CombatAbandonmentRole.Observer]: ObserverMessageHandler;
}

export interface CombatEndMessageHandlers {
    [CombatEndReasonType.PlayerVictory]: MessageHandler;
    [CombatEndReasonType.PlayerEvasion]: MessageHandler;
    [CombatEndReasonType.PlayerAbandonment]: MessageHandler;
    default: MessageHandler;
}
