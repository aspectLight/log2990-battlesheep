/**
 * @interface PlayerKickedResponse
 * @description Response DTO for player kick action
 */
export interface PlayerKickedResponse {
    /**
     * @property Whether the player was successfully kicked
     */
    readonly success: boolean;

    /**
     * @property ID of the player who was kicked
     */
    readonly playerId: string;
}
