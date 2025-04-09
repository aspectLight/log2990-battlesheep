import { BaseContentMessage } from '@app/interfaces/core/base.interface';

export interface ChatMessage extends BaseContentMessage {
    readonly sender: string;
    readonly isFromCurrentUser?: boolean;
}

export interface DisplayChatMessage extends BaseContentMessage {
    senderId: string;
}

export interface SystemMessage extends BaseContentMessage {
    isSystem: boolean;
}
