import { CommentaryCategory, CommentaryMessageType } from '@app/enums/combat-commentary.enum';

export interface CommentaryMessage {
    id: number;
    type: CommentaryMessageType;
    category: CommentaryCategory;
    text: string;
    timestamp: Date;
}
