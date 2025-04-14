import { CombatAbandonmentRole, CombatEvasionRole, CombatVictoryRole } from '@app/enums/journal.enum';
import { MessageHandler, ObserverMessageHandler, PlayerToStringFn } from '@app/types/journal.type';
import { CombatEndReasonType } from '@common/dtos/combat-event.dto';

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
