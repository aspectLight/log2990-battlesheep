/**
 * @interface RoomCreatedResponse
 * @description Response object when a room is successfully created
 */
export interface RoomCreatedResponse {
    /**
     * @property Unique ID of the created room
     */
    readonly roomId: string;
}
