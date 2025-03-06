export * from './game-state-events';
export * from './player-action-events';

import { GameStatePayloadMap } from './game-state-events';
import { PlayerActionPayloadMap } from './player-action-events';

export type EventPayloadMap = GameStatePayloadMap & PlayerActionPayloadMap;
