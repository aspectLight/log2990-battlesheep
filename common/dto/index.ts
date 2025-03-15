/**
 * Socket Events and Payloads
 *
 * This module exports all socket event types and their corresponding payload maps
 * for type-safe client-server communication.
 */

// Import all event maps for combined type
import { CombatSocketEvent, CombatSocketEventMap } from './live-session/combat.event-type';
import { GameStateEventMap, GameStateSocketEvent } from './live-session/game-state.event-type';
import { GameSocketEvent, GameSocketEventMap } from './live-session/game.event-type';
import { PlayerSocketEvent, PlayerSocketEventMap } from './live-session/player.event-type';
import { TimerEvent, TimerEventMap } from './live-session/timer.event-type';
import { WorldGridEvent, WorldSocketEventMap } from './live-session/world.event-type';
import { WaitingRoomEvent, WaitingRoomEventMap } from './session/waiting-room.event-type';

// Export enums directly
export { CombatSocketEvent } from './live-session/combat.event-type';
export { GameStateSocketEvent } from './live-session/game-state.event-type';
export { GameSocketEvent } from './live-session/game.event-type';
export { PlayerSocketEvent } from './live-session/player.event-type';
export { TimerEvent } from './live-session/timer.event-type';
export { WorldGridEvent } from './live-session/world.event-type';
export {
    RoomEndReason,
    RoomFailureReason,
    StartGameFailureReason,
    WaitingRoomEvent,
    WaitingRoomEventMap,
    WaitingRoomResponseMap,
} from './session/waiting-room.event-type';

/**
 * Combined Socket Event Type
 *
 * Union of all socket event enums from different modules.
 * This provides a comprehensive list of all possible socket events.
 */
export type SocketEventType =
    | CombatSocketEvent
    | GameSocketEvent
    | GameStateSocketEvent
    | PlayerSocketEvent
    | TimerEvent
    | WorldGridEvent
    | WaitingRoomEvent;

/**
 * Event payload map
 * Maps socket event strings to their corresponding payload types
 *
 * This is a string-indexed map for compatibility with socket.io,
 * which uses string events rather than enum values directly.
 */
export interface EventPayloadMap
    extends CombatSocketEventMap,
        GameSocketEventMap,
        GameStateEventMap,
        PlayerSocketEventMap,
        TimerEventMap,
        WorldSocketEventMap,
        WaitingRoomEventMap {}

// Re-export all DTOs for ease of access
export * from './game/game.dto';
export * from './session/events/waiting-room-event.dto';
export * from './session/requests/start-live-session.request';
export * from './session/responses/start-live-session.response';
export * from './session/waiting-room-player.dto';
export * from './shared/position.dto';
