/**
 * Response DTO for player abandonment action
 */
export interface PlayerAbandonmentResponseDto {
    /**
     * The ID of the channel/room where the game is taking place
     */
    readonly channelId: string;

    /**
     * Indicates whether the abandonment action was successful
     */
    readonly success: boolean;

    /**
     * Optional ID of the player who abandoned the game
     */
    readonly playerId?: string;
}

/**
 * Response DTO for player end turn action
 */
export interface PlayerEndTurnResponseDto {
    /**
     * Indicates whether the end turn action was successful
     */
    readonly success: boolean;
}
