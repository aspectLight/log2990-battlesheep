import { WorldGridEventType } from './types/board.event-type';
import { GameStateEventType } from './types/game-state.event-type';
import { GameTurnEventType } from './types/game-turn.event-type';
import { PlayerAbandonmentType, PlayerEventType } from './types/player.event-type';
import { TimerEventType } from './types/timer.event-type';

import { WorldGridEventPayloadMap } from './payloads/board.event-payload';
import { GameStateEventPayloadMap } from './payloads/game-state.event-payload';
import { TurnEventPayloadMap } from './payloads/game-turn.event-payload';
import { PlayerAbandonedEventPayloadMap, PlayerEventPayloadMap } from './payloads/player.event-payload';
import { TimerEventPayloadMap } from './payloads/timer.event-payload';

export type GameEventType = TimerEventType | GameTurnEventType | GameStateEventType | PlayerEventType | WorldGridEventType | PlayerAbandonmentType;

export type EventPayloadMap = TimerEventPayloadMap &
    TurnEventPayloadMap &
    GameStateEventPayloadMap &
    PlayerEventPayloadMap &
    PlayerAbandonedEventPayloadMap &
    WorldGridEventPayloadMap;
