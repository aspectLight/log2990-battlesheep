export interface ChatMessage {
    readonly id: string;
    readonly sender: string;
    readonly content: string;
    readonly timestamp: Date;
    readonly isFromCurrentUser: boolean;
}
