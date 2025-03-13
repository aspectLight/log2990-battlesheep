import { StartGameFailureReason } from '../waiting-room.event-type';

/**
 * @interface StartLiveSessionResponse
 * @description Response object for starting a live session
 */
export interface StartLiveSessionResponse {
    /**
     * @property Whether the game was successfully started
     */
    readonly success: boolean;

    /**
     * @property Reason for failure if the game could not be started
     */
    readonly reason?: StartGameFailureReason;
}
