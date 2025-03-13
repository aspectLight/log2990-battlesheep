import { CombatCompletedEventDto } from '@app/modules/live-session/dto/events/combat.event.dto';
import { CombatInitializeRequestDto } from '@app/modules/live-session/dto/requests/combat.request.dto';
import { CombatInitializeResponseDto } from '@app/modules/live-session/dto/responses/combat.response.dto';

/**
 * Combat Socket Events
 *
 * This enum defines all the websocket event identifiers related to combat functionality.
 * Used for bidirectional client-server communication via socket.io.
 *
 * @enum {string}
 */
export enum CombatSocketEvent {
    /**
     * Client -> Server: Initialize a combat encounter
     * Triggered when a player initiates combat with another entity
     */
    Initialize = 'player:combat:initialize',

    /**
     * Server -> Client: Combat has been completed
     * Emitted when a combat encounter concludes with a winner and loser
     */
    Completed = 'player:combat:completed',

    /**
     * Server -> Client: Response to a combat initialization
     * Acknowledgment message for combat initialization requests
     */
    Response = 'combat:response',
}

/**
 * Combat Socket Event Payload Map
 *
 * Maps each combat event type to its corresponding payload DTO.
 * This provides type safety for socket event data handling.
 *
 * @type {Object}
 */
export type CombatSocketEventMap = {
    /**
     * Payload for combat initialization requests
     * Contains player ID, target ID, and position information
     */
    [CombatSocketEvent.Initialize]: CombatInitializeRequestDto;

    /**
     * Payload for combat completion events
     * Contains information about the combat result (winner, loser)
     */
    [CombatSocketEvent.Completed]: CombatCompletedEventDto;

    /**
     * Payload for combat initialization responses
     * Contains success/failure status and any error information
     */
    [CombatSocketEvent.Response]: CombatInitializeResponseDto;
};
