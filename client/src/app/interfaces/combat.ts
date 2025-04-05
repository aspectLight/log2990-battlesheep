import { CommentaryCategory, CommentaryMessageType } from '@app/enums/combat-commentary.enum';
import { CombatAction } from '@app/enums/combat.enum';
import { CombatActionType } from '@common/dtos/combat-event.dto';
import { Avatar } from '@common/enums/avatar.enum';

export interface CombatState {
    channelId: string;
    attackerId: string;
    defenderId: string;
    currentAttackerId: string;
    turnDuration: number;
    turnTimeRemaining: number;
    evasionAttemptsLeft: {
        [playerId: string]: number;
    };
}

export interface CombatParticipant {
    id: string;
    name: string;
    avatar: Avatar;
    health: number;
    maxHealth: number;
}

export interface ActionResult {
    isSuccessful: boolean;
    actionTaken: CombatAction;
    isPlayerAction: boolean;
    actionType: CombatActionType;
}

export interface CommentaryMessage {
    id: number;
    type: CommentaryMessageType;
    category: CommentaryCategory;
    text: string;
    timestamp: Date;
}
