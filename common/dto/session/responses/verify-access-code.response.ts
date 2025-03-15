import { RoomFailureReason } from '../waiting-room.event-type';

/**
 * @interface VerifyAccessCodeResponse
 * @description Response for an access code verification attempt
 */
export interface VerifyAccessCodeResponse {
    /**
     * @property Whether the access code is valid
     */
    readonly isValid: boolean;

    /**
     * @property Room ID associated with the access code (if valid)
     */
    readonly roomId?: string;

    /**
     * @property Current number of players in the room (if valid)
     */
    readonly playerCount?: number;

    /**
     * @property Maximum number of players allowed in the room (if valid)
     */
    readonly maxPlayers?: number;

    /**
     * @property Whether the room has capacity for more players
     */
    readonly hasCapacity?: boolean;

    /**
     * @property Reason for failure if the access code is invalid or room is full
     */
    readonly reason?: RoomFailureReason;
}
