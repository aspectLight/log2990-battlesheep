import { CombatEndReasonType } from '@app/modules/live-session/events/event-types';
import { CombatState } from '@app/modules/live-session/models/combat.model';
import { SessionParticipant } from '@app/modules/live-session/models/participant.model';
import { CombatActionType } from '@common/dtos/combat-event.dto';

export interface DiceRollResult {
    value: number;
    sides: number;
}

export interface BaseCombatIdentifiers {
    channelId: string;
    attackerId: string;
    defenderId: string;
}

export interface CombatStateContainer {
    combat: CombatState;
}

export interface RollResultData {
    attackerRoll: DiceRollResult;
    defenderRoll: DiceRollResult;
    attackerTotal: number;
    defenderTotal: number;
}

export interface ParticipantsPair {
    attacker: SessionParticipant;
    defender: SessionParticipant;
}

export interface AttackResult extends RollResultData {
    isSuccessful: boolean;
    damage: number;
}

export interface CombatEndEventParams extends BaseCombatIdentifiers {
    endReason: CombatEndReasonType;
    winnerId?: string;
    loserId?: string;
}

export interface CombatData extends CombatStateContainer, ParticipantsPair {
    defenderId: string;
}

export interface CombatEventData extends BaseCombatIdentifiers, RollResultData {
    actionType: CombatActionType;
}

export interface EvasionEventData extends BaseCombatIdentifiers {
    playerId: string;
    actionType: CombatActionType;
}

export interface HandleAttackResultParams extends BaseCombatIdentifiers {
    actionType: CombatActionType;
    attackResult: AttackResult;
}

export interface AttackCalculationParams extends ParticipantsPair {
    channelId: string;
}

export interface AttackRollResult extends RollResultData {}

export interface CreateCombatParams extends BaseCombatIdentifiers {}

export interface CombatParticipants extends ParticipantsPair {
    firstAttackerId: string;
}

export interface PlayerVictoryParams extends BaseCombatIdentifiers {
    winnerId: string;
}

export interface CombatParticipantRoles {
    winnerId: string;
    loserId: string;
    winner?: SessionParticipant;
    loser?: SessionParticipant;
}

export interface EvasionSuccessParams extends BaseCombatIdentifiers {
    evadingPlayerId: string;
}

export interface PlayerAbandonmentParams extends BaseCombatIdentifiers {
    abandoningPlayerId: string;
}

export interface TimerTickParams extends BaseCombatIdentifiers {}

export interface TimerUpdateData extends CombatStateContainer {
    channelId: string;
    updatedTime: number;
}

export interface TimerExpirationData extends BaseCombatIdentifiers, CombatStateContainer {}
