export * from './game-state-events';
export * from './player-action-events';
export * from './waiting-room-events';

import { GameResultMap } from './game-state-events';
import { PlayerActionRequestMap, PlayerActionResultMap } from './player-action-events';
import { WaitingRoomRequestMap, WaitingRoomResultMap } from './waiting-room-events';

type EventRequestMap = PlayerActionRequestMap & WaitingRoomRequestMap;
type EventResultMap = GameResultMap & PlayerActionResultMap & WaitingRoomResultMap;

export type EventPayloadMap = EventRequestMap & EventResultMap;
