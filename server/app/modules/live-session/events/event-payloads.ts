/**
 * This file contains all event payloads used in the live session system.
 *
 * We consolidated all events in a single file to provide a centralized view of the
 * event system. This approach simplifies understanding the relationships between
 * different events and their payloads without navigating multiple files.
 *
 * If the file grows significantly larger with additional events, we may consider
 * splitting it into separate files by event category, but the current organization
 * facilitates easier comprehension of the complete event system.
 */
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { AdminChangeReason } from '@common/dto/game-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { BaseEventPayload, BoardElement } from './event-models';
import {
    BoardChangeOperation,
    GameStateEventType,
    GameTurnEventType,
    PlayerAbandonmentType,
    PlayerEventType,
    PositionUpdateType,
    RoomEventType,
    TimerEventType,
    WorldGridEventType,
} from './event-types';

// ==================== TIMER EVENT PAYLOADS ==================== //

export interface TimerExpiredEvent extends BaseEventPayload {
    readonly type: TimerEventType.TimerExpired;
}

export interface TimerUpdatedEvent extends BaseEventPayload {
    readonly type: TimerEventType.TimerUpdated;
    readonly timeRemaining: number;
}

export interface InternalTimerResetEvent extends BaseEventPayload {
    readonly type: TimerEventType.InternalTimerReset;
    readonly newTime?: number;
}

export interface TimerInitializedEvent extends BaseEventPayload {
    readonly type: TimerEventType.TimerInitialized;
}

export interface TimerStopEvent extends BaseEventPayload {
    readonly type: TimerEventType.TimerStop;
}

export interface TimerEventPayloadMap {
    [TimerEventType.TimerExpired]: TimerExpiredEvent;
    [TimerEventType.TimerUpdated]: TimerUpdatedEvent;
    [TimerEventType.InternalTimerReset]: InternalTimerResetEvent;
    [TimerEventType.TimerInitialized]: TimerInitializedEvent;
    [TimerEventType.TimerStop]: TimerStopEvent;
}

// ==================== TURN EVENT PAYLOADS ==================== //

export interface CurrentPlayerChangedEvent extends BaseEventPayload {
    readonly type: GameTurnEventType.CurrentPlayerChanged;
    readonly playerId: string;
}

export interface NextPlayerChangedEvent extends BaseEventPayload {
    readonly type: GameTurnEventType.NextPlayerChanged;
    readonly playerId: string;
}

export interface TurnEventPayloadMap {
    [GameTurnEventType.CurrentPlayerChanged]: CurrentPlayerChangedEvent;
    [GameTurnEventType.NextPlayerChanged]: NextPlayerChangedEvent;
}

// ==================== GAME STATE EVENT PAYLOADS ==================== //

export interface GameEndedEvent extends BaseEventPayload {
    readonly type: GameStateEventType.GameEnded;
}

export interface AdminRoleTransferredEvent extends BaseEventPayload {
    readonly type: GameStateEventType.AdminRoleTransferred;
    readonly previousAdminId: string;
    readonly newAdminId: string;
    readonly reason: AdminChangeReason;
}

export interface GameStateEventPayloadMap {
    [GameStateEventType.GameEnded]: GameEndedEvent;
    [GameStateEventType.AdminRoleTransferred]: AdminRoleTransferredEvent;
}

// ==================== PLAYER EVENT PAYLOADS ==================== //

export interface PlayerPositionUpdatedEvent extends BaseEventPayload {
    readonly type: PlayerEventType.PositionUpdated;
    readonly playerId: string;
    readonly positionUpdate: GridCoordinate;
    readonly updateType: PositionUpdateType;
}

export interface PlayerAbandonedEvent extends BaseEventPayload {
    readonly type: PlayerAbandonmentType.PlayerAbandoned;
    readonly playerId: string;
    readonly isCurrentTurnPlayer: boolean;
}

export interface MovementCompletedEvent extends BaseEventPayload {
    readonly type: PlayerEventType.MovementCompleted;
    readonly playerId: string;
    readonly finalPosition: GridCoordinate;
    readonly possiblePositions: GridCoordinate[];
}

export interface PlayerAttributesUpdatedEvent extends BaseEventPayload {
    readonly type: PlayerEventType.AttributeUpdated;
    readonly playerId: string;
    readonly attributeType: Attribute;
    readonly newValue: number;
}

export interface PlayerEventPayloadMap {
    [PlayerEventType.PositionUpdated]: PlayerPositionUpdatedEvent;
    [PlayerEventType.MovementCompleted]: MovementCompletedEvent;
    [PlayerEventType.AttributeUpdated]: PlayerAttributesUpdatedEvent;
}

export interface PlayerAbandonedEventPayloadMap {
    [PlayerAbandonmentType.PlayerAbandoned]: PlayerAbandonedEvent;
}

// ==================== WORLD GRID EVENT PAYLOADS ==================== //

export interface BoardChangedEvent extends BaseEventPayload {
    readonly type: WorldGridEventType.BoardChanged;
    readonly operationType: BoardChangeOperation;
    readonly targetElement: BoardElement;
}

export interface WorldGridEventPayloadMap {
    [WorldGridEventType.BoardChanged]: BoardChangedEvent;
}

// ==================== ROOM EVENT PAYLOADS ==================== //

export interface RoomLockChangedPayload extends BaseEventPayload {
    readonly type: RoomEventType.RoomLockChanged;
    readonly isLocked: boolean;
}

export interface RoomEventPayloadMap {
    [RoomEventType.RoomLockChanged]: RoomLockChangedPayload;
}

// ==================== COMBINED EVENT PAYLOAD MAP ==================== //

export type EventPayloadMap = TimerEventPayloadMap &
    TurnEventPayloadMap &
    GameStateEventPayloadMap &
    PlayerEventPayloadMap &
    PlayerAbandonedEventPayloadMap &
    WorldGridEventPayloadMap &
    RoomEventPayloadMap;
