/**
 * @interface AdminLeftNotificationDto
 * @description Event data for when a player voluntarily leaves a room
 */
export interface AdminLeftNotificationDto {
    /**
     * @property ID of the room
     */
    readonly roomId: string;

    /**
     * @property ID of the player who left for validation
     */
    readonly playerId: string;
}
