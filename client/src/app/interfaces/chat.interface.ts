/**
 * Interface representing a chat message in the application.
 * Provides a consistent structure for displaying and managing
 * chat communications between users.
 */
export interface ChatMessage {
    readonly id: string;
    readonly sender: string;
    readonly content: string;
    readonly timestamp: Date;
    readonly isFromCurrentUser: boolean;
}
