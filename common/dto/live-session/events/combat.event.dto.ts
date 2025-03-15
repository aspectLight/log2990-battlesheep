/**
 * Event DTO for combat completion
 *
 * Represents the result of a completed combat encounter between two players.
 * Used to notify clients about combat outcomes.
 */
export interface CombatCompletedEventDto {
    /**
     * Unique identifier for the channel/room where the game is taking place
     */
    readonly channelId: string;

    /**
     * Unique identifier for the player who won the combat
     */
    readonly winnerId: string;

    /**
     * Unique identifier for the player who lost the combat
     */
    readonly loserId: string;
}
