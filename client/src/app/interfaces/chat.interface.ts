export interface BaseMessageInfo {
    id: string;
    timestamp: Date;
}

export interface BaseContentMessage extends BaseMessageInfo {
    content: string;
}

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
