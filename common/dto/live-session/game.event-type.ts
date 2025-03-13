import { CurrentPlayerChangedEventDto, GameEndedEventDto, NextPlayerChangedEventDto } from './events/game-state.event.dto';
import { GameInitializationRequestDto } from './requests/game-init.request.dto';
import { GameInitializationResponseDto } from './responses/game-init.response.dto';

/**
 * Game Socket Events
 *
 * This enum defines all the websocket event identifiers related to game state functionality.
 * Used for bidirectional client-server communication via socket.io.
 *
 * @enum {string}
 */
export enum GameSocketEvent {
    /**
     * Client -> Server: Initialize a new game session
     * Triggered when a game session needs to be created or joined
     */
    Initialize = 'game:action:initialize',

    /**
     * Server -> Client: Turn transition has occurred
     * Emitted when the active turn changes from one player to another
     */
    TurnTransition = 'game:state:turnTransition',

    /**
     * Server -> Client: Current active player has changed
     * Emitted when the currently active player changes
     */
    CurrentPlayerChanged = 'game:state:currentPlayerChanged',

    /**
     * Server -> Client: Response to game initialization
     * Acknowledgment message for game initialization requests
     */
    InitializeResponse = 'game:initialize:response',

    /**
     * Server -> Client: Next player has changed
     * Emitted when the next player changes
     */
    NextPlayerChanged = 'game:state:nextPlayerChanged',

    /**
     * Server -> Client: Game has ended
     * Emitted when the game ends
     */
    GameEnded = 'game:state:gameEnded',
}

/**
 * Game Socket Event Payload Map
 *
 * Maps each game event type to its corresponding payload DTO.
 * This provides type safety for socket event data handling.
 *
 * @type {Object}
 */
export type GameSocketEventMap = {
    /**
     * Payload for game initialization requests
     * Contains game configuration and player information
     */
    [GameSocketEvent.Initialize]: GameInitializationRequestDto;

    /**
     * Payload for current player change events
     * Contains the ID of the new active player
     */
    [GameSocketEvent.CurrentPlayerChanged]: CurrentPlayerChangedEventDto;

    /**
     * Payload for game initialization responses
     * Contains the complete game state and configuration after initialization
     */
    [GameSocketEvent.InitializeResponse]: GameInitializationResponseDto;

    /**
     * Payload for next player change events
     * Contains the ID of the player who will have the next turn
     */
    [GameSocketEvent.NextPlayerChanged]: NextPlayerChangedEventDto;

    /**
     * Payload for game ended events
     * Contains information about why the game ended and who won
     */
    [GameSocketEvent.GameEnded]: GameEndedEventDto;
};
