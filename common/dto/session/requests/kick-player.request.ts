/**
 * @interface KickPlayerRequestDto
 * @description Request DTO for kicking a player from a room
 */
export interface KickPlayerRequestDto {
    /**
     * @property ID of the room to kick the player from
     */
    readonly roomId: string;

    /**
     * @property ID of the player to kick
     */
    readonly playerId: string;
}
