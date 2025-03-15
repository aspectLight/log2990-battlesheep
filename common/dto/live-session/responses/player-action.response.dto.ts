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

/**
 * Response DTO for player movement action
 */
export interface PlayerMovementResponseDto {
    /**
     * Indicates whether the movement action was successful
     */
    readonly success: boolean;
}

/**
 * DTO for movement completion notification
 */
export interface MovementCompletionDto {
    /**
     * The ID of the channel/room where the game is taking place
     */
    readonly channelId: string;

    /**
     * The ID of the player who completed movement
     */
    readonly playerId: string;

    /**
     * The final position after movement is completed
     */
    readonly finalPosition: {
        readonly row: number;
        readonly col: number;
    };
}
