/**
 * DTO for starting a live session
 */
export interface StartLiveSessionRequestDto {
    /**
     * The ID of the room to start a live session for
     */
    readonly roomId: string;
}
