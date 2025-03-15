/**
 * @interface GameStartedNotificationDto
 * @description Data transfer object for game started notification
 */
export interface GameStartedNotificationDto {
    /**
     * @property ID of the room that started a game
     */
    readonly roomId: string;
}
