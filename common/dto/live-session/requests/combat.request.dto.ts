/**
 * Request DTO for combat initialization
 *
 * Represents a request to start combat between two players.
 * Contains identifiers for both combatants and the game channel.
 */
export interface CombatInitializeRequestDto {
    /**
     * Unique identifier for the player initiating the attack
     */
    readonly attackerId: string;

    /**
     * Unique identifier for the player defending against the attack
     */
    readonly defenderId: string;

    /**
     * Unique identifier for the channel/room where the game is taking place
     */
    readonly channelId: string;
}
