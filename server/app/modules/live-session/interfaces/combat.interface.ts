import { CombatEndReasonType } from '@app/modules/live-session/events/event-types';

export interface DiceRollResult {
    value: number;
    sides: number;
}

export interface AttackResult {
    isSuccessful: boolean;
    damage: number;
    attackerRoll: DiceRollResult;
    defenderRoll: DiceRollResult;
    attackerTotal: number;
    defenderTotal: number;
}

export interface CombatEndEventParams {
    channelId: string;
    attackerId: string;
    defenderId: string;
    endReason: CombatEndReasonType;
    winnerId?: string;
    loserId?: string;
}
