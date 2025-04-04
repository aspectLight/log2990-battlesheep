export interface ChatMessage {
    readonly id: string;
    readonly sender: string;
    readonly content: string;
    readonly timestamp: Date;
    readonly isFromCurrentUser?: boolean;
}

export interface DisplayChatMessage {
    id: string;
    content: string;
    timestamp: Date;
    senderId: string;
}

export interface SystemMessage {
    id: string;
    content: string;
    timestamp: Date;
    isSystem: boolean;
}
