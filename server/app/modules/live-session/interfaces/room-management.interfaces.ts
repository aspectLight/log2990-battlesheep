/**
 * @interface KickPlayerResult
 * @description Result of kicking a player
 */
export interface KickPlayerResult {
    readonly success: boolean;
    readonly playerId: string;
    readonly errorMessage?: string;
}
