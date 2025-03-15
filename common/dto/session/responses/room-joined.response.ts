import { WaitingRoomPlayerDto } from '../waiting-room-player.dto';
import { RoomFailureReason } from '../waiting-room.event-type';

/**
 * @interface RoomJoinedResponse
 * @description Response object when a player attempts to join a room
 */
export interface RoomJoinedResponse {
    /**
     * @property Whether the player successfully joined the room
     */
    readonly isJoined: boolean;

    /**
     * @property Reason for failure if the player could not join
     */
    readonly reason?: RoomFailureReason;

    /**
     * @property ID of the host player
     */
    readonly hostId?: string;

    /**
     * @property List of players in the room
     */
    readonly players?: WaitingRoomPlayerDto[];
}
