import { BoardUpdatedEventDto } from '@app/modules/live-session/dto/events/world-grid.event.dto';

/**
 * World Socket Events
 *
 * This enum defines all the websocket event identifiers related to world state functionality.
 * Used for server-to-client communication via socket.io to synchronize the game world.
 *
 * @enum {string}
 */
export enum WorldGridEvent {
    /**
     * Server -> Client: Game board/grid has been updated
     * Emitted when there are changes to the game board that clients need to render
     */
    GridUpdated = 'world:grid:boardUpdated',
}

/**
 * World Socket Event Payload Map
 *
 * Maps each world event type to its corresponding payload DTO.
 * This provides type safety for socket event data handling.
 *
 * @type {Object}
 */
export type WorldSocketEventMap = {
    /**
     * Payload for grid update events
     * Contains the updated state of cells in the game grid
     */
    [WorldGridEvent.GridUpdated]: BoardUpdatedEventDto;
};
