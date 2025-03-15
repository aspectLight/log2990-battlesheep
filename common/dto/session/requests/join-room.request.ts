/**
 * @interface JoinRoomRequestDto
 * @description DTO for joining an existing waiting room
 */
export interface JoinRoomRequestDto {
    /**
     * @property ID of the room to join
     */
    readonly roomId: string;

    /**
     * @property Access code for the room
     */
    readonly accessCode: string;
}
