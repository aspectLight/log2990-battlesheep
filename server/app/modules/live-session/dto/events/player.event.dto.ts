import { PositionUpdateType } from '@app/modules/live-session/events/types/player.event-type';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { Attribute } from '@common/enums/attribute.enum';

/**
 * Event DTO for player abandonment state update
 *
 * Represents the state change when a player abandons the game session.
 * Contains information about the player and their final state.
 */
export interface PlayerAbandonmentEventDto {
    /**
     * Unique identifier for the player who abandoned the game
     */
    readonly playerId: string;

    /**
     * Unique identifier for the channel/room where the game is taking place
     */
    readonly channelId: string;

    /**
     * The player's final attribute values before abandonment
     */
    readonly attributes: Record<Attribute, number>;

    /**
     * Flag indicating whether the player has abandoned the game
     */
    readonly hasAbandoned: boolean;
}

/**
 * Event DTO for player position update
 *
 * Represents a change in a player's position on the game board.
 * Used to synchronize player movement across all clients.
 */
export interface PlayerPositionEventDto {
    /**
     * Unique identifier for the channel/room where the game is taking place
     */
    readonly channelId: string;

    /**
     * Unique identifier for the player who moved
     */
    readonly playerId: string;

    /**
     * The updated position coordinates on the grid
     */
    readonly positionUpdate: GridCoordinate;

    /**
     * The type of position update being performed
     * (e.g., movement, teleportation)
     */
    readonly updateType: PositionUpdateType;
}

/**
 * DTO for player possible moves
 *
 * Represents the valid positions a player can move to from their current position.
 * Used to highlight possible moves in the client UI.
 */
export interface PlayerPossibleMovesDto {
    /**
     * Unique identifier for the channel/room where the game is taking place
     */
    readonly channelId: string;

    /**
     * Unique identifier for the player
     */
    readonly playerId: string;

    /**
     * Array of grid coordinates where the player can legally move
     */
    readonly possiblePositions: GridCoordinate[];
}
