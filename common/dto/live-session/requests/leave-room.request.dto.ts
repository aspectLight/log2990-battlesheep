/**
 * @interface LeaveRoomRequestDto
 * @description DTO for leaving a waiting room
 */
export interface LeaveRoomRequestDto {
    /**
     * @property ID of the room to leave
     */
    readonly roomId: string;

    /**
     * @property ID of the player leaving
     */
    readonly playerId: string;
}
