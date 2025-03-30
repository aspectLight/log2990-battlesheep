/**
 * Socket Events and Payloads
 *
 * This module exports all socket event types and their corresponding payload maps
 * for type-safe client-server communication.
 */

import { WorldGridEvent, WorldSocketEventMap } from './board-event.dto';
import { CombatSocketEvent, CombatSocketEventMap } from './combat-event.dto';
import { DebugModeEventMap, DebugModeEventType } from './debug-event.dto';
import { GameSocketEvent, GameSocketEventMap, GameStateEventMap, GameStateSocketEvent } from './game-event.dto';
import { GameplayActionSocketEvent, GameplayActionSocketEventMap } from './gameplay-action.dto';
import { PlayerSocketEvent, PlayerSocketEventMap } from './player-event.dto';
import { WaitingRoomEvent, WaitingRoomEventMap } from './room-event.dto';
import { TimerEvent, TimerEventMap } from './time-event.dto';

/**
 * Combined Socket Event Type
 *
 * Union of all socket event enums from different modules.
 * This provides a comprehensive list of all possible socket events.
 */
export type SocketEventType =
    | CombatSocketEvent
    | DebugModeEventType
    | GameSocketEvent
    | GameStateSocketEvent
    | PlayerSocketEvent
    | TimerEvent
    | WorldGridEvent
    | WaitingRoomEvent
    | GameplayActionSocketEvent;

/**
 * Event payload map
 * Maps socket event strings to their corresponding payload types
 *
 */
export interface EventPayloadMap
    extends CombatSocketEventMap,
        DebugModeEventMap,
        GameSocketEventMap,
        GameStateEventMap,
        PlayerSocketEventMap,
        TimerEventMap,
        WorldSocketEventMap,
        WaitingRoomEventMap,
        GameplayActionSocketEventMap {}

export * from './game.dto';
export * from './position.dto';
