import { BaseContentMessage } from '@app/interfaces/core/base.interface';

export interface BaseChatMessage extends BaseContentMessage {
    isSystem?: boolean;
}

export interface ChatMessage extends BaseChatMessage {
    readonly sender: string;
    readonly isFromCurrentUser?: boolean;
}

export interface DisplayChatMessage extends BaseChatMessage {
    senderId: string;
}

export interface SystemMessage extends BaseChatMessage {
    isSystem: boolean;
}
