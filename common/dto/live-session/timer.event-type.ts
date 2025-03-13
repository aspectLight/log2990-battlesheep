import { TimerUpdateEventDto } from './events/timer.event.dto';

/**
 * Timer Socket Events
 *
 * This enum defines all the websocket event identifiers related to timer functionality.
 * Used for client-server communication via socket.io.
 *
 * @enum {string}
 */
export enum TimerEvent {
    /**
     * Event emitted when the timer value is updated
     * Sent from server to client to synchronize timer state
     */
    Updated = 'timer:updated',
}

/**
 * Timer Event Payload Map
 *
 * Maps each timer event type to its corresponding payload DTO.
 * This provides type safety for socket event data handling.
 *
 * @type {Object}
 */
export type TimerEventMap = {
    /**
     * Payload for timer update events
     * Contains the updated time remaining
     */
    [TimerEvent.Updated]: TimerUpdateEventDto;
};
