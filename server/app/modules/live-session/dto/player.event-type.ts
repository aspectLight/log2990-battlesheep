import { PlayerAbandonmentEventDto, PlayerPositionEventDto } from './events/player.event.dto';
import { PlayerAbandonmentRequestDto, PlayerEndTurnRequestDto } from './requests/player-action.request.dto';

/**
 * Player Socket Events
 *
 * This enum defines all the websocket event identifiers related to player functionality.
 * Used for bidirectional client-server communication via socket.io.
 *
 * @enum {string}
 */
export enum PlayerSocketEvent {
    /**
     * Client -> Server: Player abandons the game
     * Triggered when a player chooses to leave an ongoing game
     */
    Abandon = 'player:action:abandon',

    /**
     * Client -> Server: Player ends their turn
     * Triggered when a player completes their actions for the current turn
     */
    EndTurn = 'player:action:endTurn',

    /**
     * Server -> Client: Player position has been updated
     * Emitted when a player's position changes on the game board
     */
    PositionUpdated = 'player:position:updated',

    /**
     * Server -> Client: Player abandonment state has changed
     * Emitted when a player's abandonment status changes
     */
    AbandonmentUpdated = 'player:abandonment:stateUpdated',

    /**
     * Server -> Client: Player possible moves have been updated
     * Emitted when a player's possible moves change
     */
    PossibleMoves = 'player:possibleMoves',
}

/**
 * Player Socket Event Payload Map
 *
 * Maps each player event type to its corresponding payload DTO.
 * This provides type safety for socket event data handling.
 *
 * @type {Object}
 */
export type PlayerSocketEventMap = {
    /**
     * Payload for player abandonment action
     * Contains the player ID and relevant abandonment data
     */
    [PlayerSocketEvent.Abandon]: PlayerAbandonmentRequestDto;

    /**
     * Payload for player end turn action
     * Contains the player ID and turn-related information
     */
    [PlayerSocketEvent.EndTurn]: PlayerEndTurnRequestDto;

    /**
     * Payload for player position updates
     * Contains the player ID and new position coordinates
     */
    [PlayerSocketEvent.PositionUpdated]: PlayerPositionEventDto;

    /**
     * Payload for player abandonment state updates
     * Contains the player ID and abandonment status
     */
    [PlayerSocketEvent.AbandonmentUpdated]: PlayerAbandonmentEventDto;
};
