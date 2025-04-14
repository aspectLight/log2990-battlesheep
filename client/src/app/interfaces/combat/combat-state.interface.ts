import { Avatar } from '@common/enums/avatar.enum';

export interface CombatState {
    channelId: string;
    attackerId: string;
    defenderId: string;
    currentAttackerId: string;
    turnDuration: number;
    turnTimeRemaining: number;
    evasionAttemptsLeft: Record<string, number>;
}

export interface BaseCombatParticipant {
    id: string;
    name: string;
    avatar: Avatar;
}

export interface CombatParticipant extends BaseCombatParticipant {
    health: number;
    maxHealth: number;
}
