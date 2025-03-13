/**
 * @interface AdminLeftNotificationDto
 * @description Event data for when an admin leaves a room
 */

export interface AdminLeftNotificationDto {
    /**
     * @property ID of the room
     */
    readonly roomId: string;
}
