/**
 * @interface GameSession
 * @description Represents an active game session
 */
interface GameSession {
    readonly participants: {
        readonly id: string;
    }[];
}

/**
 * @interface GameSessionRegistry
 * @description Registry of active game sessions
 */
export interface GameSessionRegistry {
    readonly [channelId: string]: GameSession | undefined;
}
