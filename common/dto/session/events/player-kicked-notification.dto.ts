import { WaitingRoomPlayerDto } from '../waiting-room-player.dto';

/**
 * @interface PlayerKickedNotificationDto
 * @description Event data for when a player is kicked from a room
 */
export interface PlayerKickedNotificationDto {
    /**
     * @property ID of the room
     */
    readonly roomId: string;

    /**
     * @property ID of the player who was kicked
     */
    readonly playerId: string;

    /**
     * @property Current players in the room after the player was kicked
     */
    readonly players?: WaitingRoomPlayerDto[];
}
