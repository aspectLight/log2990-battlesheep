import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { CombatActionType } from '@common/dtos/combat-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { ItemType } from '@common/enums/item.enum';
import { BaseEventPayload, BoardElement, DiceRoll, GameplayAction } from './event-models';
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

export interface TimerStopEvent extends BaseEventPayload {
    readonly type: TimerEventType.TimerStop;
}

export interface TimerPausedEvent extends BaseEventPayload {
    readonly type: TimerEventType.TimerPaused;
    readonly timeRemaining: number;
}

export interface TimerResumedEvent extends BaseEventPayload {
    readonly type: TimerEventType.TimerResumed;
    readonly timeRemaining: number;
}

export interface TimerEventPayloadMap {
    [TimerEventType.TimerExpired]: TimerExpiredEvent;
    [TimerEventType.TimerUpdated]: TimerUpdatedEvent;
    [TimerEventType.InternalTimerReset]: InternalTimerResetEvent;
    [TimerEventType.TimerInitialized]: TimerInitializedEvent;
    [TimerEventType.TimerStop]: TimerStopEvent;
    [TimerEventType.TimerPaused]: TimerPausedEvent;
    [TimerEventType.TimerResumed]: TimerResumedEvent;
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

export interface GameSessionInitializedEvent extends BaseEventPayload {
    readonly type: GameStateEventType.GameSessionInitialized;
}

export interface GameStateEventPayloadMap {
    [GameStateEventType.GameEnded]: GameEndedEvent;
    [GameStateEventType.AdminRoleTransferred]: AdminRoleTransferredEvent;
    [GameStateEventType.GameSessionInitialized]: GameSessionInitializedEvent;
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

export interface PlayerItemPickupEvent extends BaseEventPayload {
    readonly type: PlayerEventType.ItemPickup;
    readonly playerId: string;
    readonly itemType: ItemType;
    readonly position: GridCoordinate;
}

export interface PlayerItemDropEvent extends BaseEventPayload {
    readonly type: PlayerEventType.ItemDrop;
    readonly playerId: string;
    readonly itemType: ItemType;
}

export interface PlayerInventoryFullEvent extends BaseEventPayload {
    readonly type: PlayerEventType.InventoryFull;
    readonly playerId: string;
    readonly currentItems: ItemType[];
    readonly newItemType: ItemType;
    readonly position: GridCoordinate;
}

export interface PlayerInventoryChoiceEvent extends BaseEventPayload {
    readonly type: PlayerEventType.InventoryChoice;
    readonly itemToDiscard: ItemType;
    readonly position: GridCoordinate;
    readonly playerId: string;
}

export interface PlayerEventPayloadMap {
    [PlayerEventType.PositionUpdated]: PlayerPositionUpdatedEvent;
    [PlayerEventType.MovementCompleted]: MovementCompletedEvent;
    [PlayerEventType.AttributeUpdated]: PlayerAttributesUpdatedEvent;
    [PlayerEventType.ActionsPerRoundChanged]: ActionsPerRoundChangedEvent;
    [PlayerEventType.InventoryFull]: PlayerInventoryFullEvent;
    [PlayerEventType.InventoryChoice]: PlayerInventoryChoiceEvent;
    [PlayerEventType.ItemPickup]: PlayerItemPickupEvent;
    [PlayerEventType.ItemDrop]: PlayerItemDropEvent;
}

export interface PlayerAbandonedEventPayloadMap {
    [PlayerAbandonmentType.PlayerAbandoned]: PlayerAbandonedEvent;
}

// ==================== WORLD GRID EVENT PAYLOADS ==================== //

export interface BoardChangedEvent extends BaseEventPayload {
    readonly type: WorldGridEventType.BoardChanged;
    readonly operationType: BoardChangeOperation;
    readonly targetElement: BoardElement;
    readonly playerId: string;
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
    readonly actions: GameplayAction[];
}

export interface GameplayActionPerformedEvent extends BaseEventPayload {
    readonly type: GameplayActionEventType.ActionPerformed;
}

export interface GameplayActionEventPayloadMap {
    [GameplayActionEventType.AvailableActionsUpdated]: GameplayActionsAvailableEvent;
    [GameplayActionEventType.ActionPerformed]: GameplayActionPerformedEvent;
}

// ==================== COMBAT EVENT PAYLOADS ==================== //

export interface CombatTurnChangedEvent extends BaseEventPayload {
    readonly type: CombatEventType.TurnChanged;
    readonly attackerId: string;
    readonly defenderId: string;
    readonly currentAttackerId: string;
}

export interface CombatTurnEndEvent extends BaseEventPayload {
    readonly type: TimerEventType.CombatTurnEnd;
    readonly attackerId: string;
    readonly defenderId: string;
}

export interface CombatTimerUpdateEvent extends BaseEventPayload {
    readonly type: TimerEventType.CombatTimerUpdate;
    readonly turnTimeRemaining: number;
}

export interface CombatTimerExpiredEvent extends BaseEventPayload {
    readonly type: TimerEventType.CombatTimerExpired;
    readonly attackerId: string;
    readonly defenderId: string;
}

export interface CombatAttackSuccessEvent extends BaseEventPayload {
    readonly type: CombatEventType.AttackSuccess;
    readonly channelId: string;
    readonly attackerId: string;
    readonly defenderId: string;
    readonly actionType: CombatActionType;
    readonly attackerRoll: DiceRoll;
    readonly defenderRoll: DiceRoll;
    readonly attackerTotal: number;
    readonly defenderTotal: number;
}

export interface CombatAttackMissEvent extends BaseEventPayload {
    readonly type: CombatEventType.AttackMiss;
    readonly channelId: string;
    readonly attackerId: string;
    readonly defenderId: string;
    readonly actionType: CombatActionType;
    readonly attackerRoll: DiceRoll;
    readonly defenderRoll: DiceRoll;
    readonly attackerTotal: number;
    readonly defenderTotal: number;
}

export interface CombatEvasionSuccessEvent extends BaseEventPayload {
    readonly type: CombatEventType.EvasionSuccess;
    readonly channelId: string;
    readonly playerId: string;
    readonly attackerId: string;
    readonly defenderId: string;
    readonly actionType: CombatActionType;
}

export interface CombatEvasionFailureEvent extends BaseEventPayload {
    readonly type: CombatEventType.EvasionFailure;
    readonly channelId: string;
    readonly playerId: string;
    readonly attackerId: string;
    readonly defenderId: string;
    readonly actionType: CombatActionType;
}

export interface CombatEndedEvent extends BaseEventPayload {
    readonly type: CombatEventType.CombatEnded;
    readonly channelId: string;
    readonly attackerId: string;
    readonly defenderId: string;
    readonly endReason: CombatEndReasonType;
    readonly winnerId?: string;
    readonly loserId?: string;
}

export interface CombatWinsUpdatedEvent extends BaseEventPayload {
    readonly type: CombatEventType.CombatWinsUpdated;
    readonly playerId: string;
    readonly newValue: number;
}

export interface CombatEventPayloadMap {
    [CombatEventType.TurnChanged]: CombatTurnChangedEvent;
    [CombatEventType.AttackSuccess]: CombatAttackSuccessEvent;
    [CombatEventType.AttackMiss]: CombatAttackMissEvent;
    [CombatEventType.EvasionSuccess]: CombatEvasionSuccessEvent;
    [CombatEventType.EvasionFailure]: CombatEvasionFailureEvent;
    [CombatEventType.CombatEnded]: CombatEndedEvent;
    [CombatEventType.CombatWinsUpdated]: CombatWinsUpdatedEvent;
    [TimerEventType.CombatTurnEnd]: CombatTurnEndEvent;
    [TimerEventType.CombatTimerUpdate]: CombatTimerUpdateEvent;
    [TimerEventType.CombatTimerExpired]: CombatTimerExpiredEvent;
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
