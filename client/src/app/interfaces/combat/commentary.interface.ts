import { CommentaryCategory, CommentaryMessageType } from '@app/enums/combat.enum';
import { BaseRollResult } from './dice.interface';

export interface BaseCommentaryMessage {
    id: number;
    type: CommentaryMessageType;
    category: CommentaryCategory;
    text: string;
    timestamp: Date;
}

export interface CommentaryMessage extends BaseCommentaryMessage {}

export interface CombatMessageParams extends BaseRollResult {}
