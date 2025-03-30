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
import { GameplayActionType } from '@common/dtos/gameplay-action.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { BaseEventPayload, BoardElement } from './event-models';
import {
    BoardChangeOperation,
    CombatEndReasonType,
    CombatEventType,
    GameStateEventType,
    GameTurnEventType,
    GameplayActionEventType,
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

export interface TimerStopEvent {
    readonly type: TimerEventType.TimerStop;
    readonly channelId: string;
}

/**
 * Timer paused event
 */
export interface TimerPausedEvent {
    readonly type: TimerEventType.TimerPaused;
    readonly channelId: string;
    readonly timeRemaining: number;
}

/**
 * Timer resumed event
 */
export interface TimerResumedEvent {
    readonly type: TimerEventType.TimerResumed;
    readonly channelId: string;
    readonly timeRemaining: number;
}

/**
 * Combat turn end event
 */
export interface CombatTurnEndEvent {
    readonly type: TimerEventType.CombatTurnEnd;
    readonly channelId: string;
    readonly attackerId: string;
    readonly defenderId: string;
}

/**
 * Combat timer update event
 */
export interface CombatTimerUpdateEvent {
    readonly type: TimerEventType.CombatTimerUpdate;
    readonly channelId: string;
    readonly turnTimeRemaining: number;
}

/**
 * Combat timer expired event
 */
export interface CombatTimerExpiredEvent {
    readonly type: TimerEventType.CombatTimerExpired;
    readonly channelId: string;
    readonly attackerId: string;
    readonly defenderId: string;
}

export interface TimerEventPayloadMap {
    [TimerEventType.TimerExpired]: TimerExpiredEvent;
    [TimerEventType.TimerUpdated]: TimerUpdatedEvent;
    [TimerEventType.InternalTimerReset]: InternalTimerResetEvent;
    [TimerEventType.TimerInitialized]: TimerInitializedEvent;
    [TimerEventType.TimerStop]: TimerStopEvent;
    [TimerEventType.TimerPaused]: TimerPausedEvent;
    [TimerEventType.TimerResumed]: TimerResumedEvent;
    [TimerEventType.CombatTurnEnd]: CombatTurnEndEvent;
    [TimerEventType.CombatTimerUpdate]: CombatTimerUpdateEvent;
    [TimerEventType.CombatTimerExpired]: CombatTimerExpiredEvent;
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
}

export interface PlayerAttributesUpdatedEvent extends BaseEventPayload {
    readonly type: PlayerEventType.AttributeUpdated;
    readonly playerId: string;
    readonly attributeType: Attribute;
    readonly newValue: number;
}

export interface ActionsPerRoundChangedEvent extends BaseEventPayload {
    readonly type: PlayerEventType.ActionsPerRoundChanged;
    readonly playerId: string;
    readonly newValue: number;
}

export interface PlayerEventPayloadMap {
    [PlayerEventType.PositionUpdated]: PlayerPositionUpdatedEvent;
    [PlayerEventType.MovementCompleted]: MovementCompletedEvent;
    [PlayerEventType.AttributeUpdated]: PlayerAttributesUpdatedEvent;
    [PlayerEventType.ActionsPerRoundChanged]: ActionsPerRoundChangedEvent;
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

// ==================== GAMEPLAY ACTION EVENT PAYLOADS ==================== //

export interface GameplayActionsAvailableEvent extends BaseEventPayload {
    readonly type: GameplayActionEventType.AvailableActionsUpdated;
    readonly playerId: string;
    readonly actions: {
        readonly type: GameplayActionType;
        readonly targetPosition: GridCoordinate;
    }[];
}

export interface GameplayActionEventPayloadMap {
    [GameplayActionEventType.AvailableActionsUpdated]: GameplayActionsAvailableEvent;
}

// ==================== COMBAT EVENT PAYLOADS ==================== //

/**
 * Event emitted when combat turn changes to a new player
 */
export interface CombatTurnChangedEvent extends BaseEventPayload {
    readonly type: CombatEventType.TurnChanged;
    readonly attackerId: string;
    readonly defenderId: string;
    readonly currentAttackerId: string;
}

export interface CombatAttackSuccessEvent extends BaseEventPayload {
    readonly type: CombatEventType.AttackSuccess;
    readonly attackerId: string;
    readonly defenderId: string;
}

export interface CombatAttackMissEvent extends BaseEventPayload {
    readonly type: CombatEventType.AttackMiss;
    readonly attackerId: string;
    readonly defenderId: string;
}

export interface CombatEvasionSuccessEvent extends BaseEventPayload {
    readonly type: CombatEventType.EvasionSuccess;
    readonly playerId: string;
    readonly attackerId: string;
    readonly defenderId: string;
}

export interface CombatEvasionFailureEvent extends BaseEventPayload {
    readonly type: CombatEventType.EvasionFailure;
    readonly playerId: string;
    readonly attackerId: string;
    readonly defenderId: string;
}

/**
 * Combat ended event with reason
 */
export interface CombatEndedEvent extends BaseEventPayload {
    readonly type: CombatEventType.CombatEnded;
    readonly channelId: string;
    readonly attackerId: string;
    readonly defenderId: string;
    readonly endReason: CombatEndReasonType;
    readonly winnerId?: string;
    readonly loserId?: string;
}

export interface CombatEventPayloadMap {
    [CombatEventType.TurnChanged]: CombatTurnChangedEvent;
    [CombatEventType.AttackSuccess]: CombatAttackSuccessEvent;
    [CombatEventType.AttackMiss]: CombatAttackMissEvent;
    [CombatEventType.EvasionSuccess]: CombatEvasionSuccessEvent;
    [CombatEventType.EvasionFailure]: CombatEvasionFailureEvent;
    [CombatEventType.CombatEnded]: CombatEndedEvent;
}

// ==================== COMBINED EVENT PAYLOAD MAP ==================== //

export type EventPayloadMap = TimerEventPayloadMap &
    TurnEventPayloadMap &
    GameStateEventPayloadMap &
    PlayerEventPayloadMap &
    PlayerAbandonedEventPayloadMap &
    WorldGridEventPayloadMap &
    RoomEventPayloadMap &
    GameplayActionEventPayloadMap &
    CombatEventPayloadMap;
