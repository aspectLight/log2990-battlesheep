/**
 * Event DTO for timer updates
 *
 * Represents a timer state update that needs to be communicated to clients.
 * Used to synchronize time-related game mechanics across all clients.
 */
export interface TimerUpdateEventDto {
    /**
     * Unique identifier for the channel/room where the game is taking place
     */
    readonly channelId: string;

    /**
     * The remaining time in seconds
     */
    readonly timeRemaining: number;
}
