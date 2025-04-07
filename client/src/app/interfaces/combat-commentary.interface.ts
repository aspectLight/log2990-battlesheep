import { CommentaryCategory, CommentaryMessageType } from '@app/enums/combat-commentary.enum';

export interface BaseCommentaryMessage {
    id: number;
    type: CommentaryMessageType;
    category: CommentaryCategory;
    text: string;
    timestamp: Date;
}

export interface CommentaryMessage extends BaseCommentaryMessage {}
