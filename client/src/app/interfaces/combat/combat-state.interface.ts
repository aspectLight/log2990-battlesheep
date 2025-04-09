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

export interface CombatParticipant {
    id: string;
    name: string;
    avatar: Avatar;
    health: number;
    maxHealth: number;
}
