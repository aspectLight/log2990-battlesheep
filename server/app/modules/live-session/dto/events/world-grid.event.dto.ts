import { BoardElement } from '@app/modules/live-session/events/models/board-element.model';
import { BoardChangeOperation } from '@app/modules/live-session/events/types/board.event-type';

/**
 * Event DTO for board updates
 *
 * Represents an update to the game board that needs to be communicated to clients.
 * Contains information about what changed on the board and where.
 */
export interface BoardUpdatedEventDto {
    /**
     * Unique identifier for the channel/room where the game is taking place
     */
    readonly channelId: string;

    /**
     * The type of operation being performed on the board
     * (e.g., add, remove, update)
     */
    readonly operationType: BoardChangeOperation;

    /**
     * The board element that has been modified
     * Contains position and state information
     */
    readonly targetElement: BoardElement;
}
