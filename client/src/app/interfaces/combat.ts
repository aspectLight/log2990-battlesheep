import { Avatar } from '@common/enums/avatar.enum';

export interface Combat {}

export interface CombatState {
    attackerId: string;
    defenderId: string;
    currentAttackerId: string;
    channelId: string;
    turnTimeRemaining: number;
    turnDuration: number;
    evasionAttemptsLeft: {
        [playerId: string]: number;
    };
}

export interface DiceRoll {
    value: number;
    sides: number;
}

export interface AttackResult {
    isSuccessful: boolean;
    damage: number;
    attackerRoll: DiceRoll;
    defenderRoll: DiceRoll;
    attackerTotal: number;
    defenderTotal: number;
}

export interface CombatParticipant {
    id: string;
    name: string;
    avatar: Avatar;
    health: number;
    maxHealth: number;
}

export enum CombatAction {
    Attack = 'ATTACK',
    Evade = 'EVADE',
}
