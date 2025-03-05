import { GameStatePayloadMap, PlayerActionPayloadMap } from '@app/shared/events';

export type EventPayloadMap = GameStatePayloadMap & PlayerActionPayloadMap;
