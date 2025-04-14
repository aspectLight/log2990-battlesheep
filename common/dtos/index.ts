import { WorldGridEvent, WorldSocketEventMap } from './board-event.dto';
import { ChatSocketEvent, ChatSocketEventMap } from './chat-event.dto';
import { CombatSocketEvent, CombatSocketEventMap } from './combat-event.dto';
import { DebugModeEventMap, DebugModeEventType } from './debug-event.dto';
import { GameSocketEvent, GameSocketEventMap, GameStateEventMap, GameStateSocketEvent } from './game-event.dto';
import { GameplayActionSocketEvent, GameplayActionSocketEventMap } from './gameplay-action.dto';
import { PlayerSocketEvent, PlayerSocketEventMap } from './player-event.dto';
import { WaitingRoomEvent, WaitingRoomEventMap } from './room-event.dto';
import { TimerEvent, TimerEventMap } from './time-event.dto';

export type SocketEventType =
    | CombatSocketEvent
    | DebugModeEventType
    | GameSocketEvent
    | GameStateSocketEvent
    | PlayerSocketEvent
    | TimerEvent
    | WorldGridEvent
    | WaitingRoomEvent
    | GameplayActionSocketEvent
    | ChatSocketEvent;

export interface EventPayloadMap
    extends CombatSocketEventMap,
        DebugModeEventMap,
        GameSocketEventMap,
        GameStateEventMap,
        PlayerSocketEventMap,
        TimerEventMap,
        WorldSocketEventMap,
        WaitingRoomEventMap,
        GameplayActionSocketEventMap,
        ChatSocketEventMap {}

export * from './game.dto';
export * from './position.dto';
