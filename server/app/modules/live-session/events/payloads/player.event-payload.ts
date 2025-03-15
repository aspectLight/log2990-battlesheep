import { PlayerAbandonmentType, PlayerEventType, PositionUpdateType } from '@app/modules/live-session/events/types/player.event-type';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';
import { Attribute } from '@common/enums/attribute.enum';

export interface PlayerPositionUpdatedEvent {
    readonly type: PlayerEventType.PositionUpdated;
    readonly channelId: string;
    readonly playerId: string;
    readonly positionUpdate: GridCoordinate;
    readonly updateType: PositionUpdateType;
}

export interface PlayerAbandonedEvent {
    readonly type: PlayerAbandonmentType.PlayerAbandoned;
    readonly channelId: string;
    readonly playerId: string;
    readonly isCurrentTurnPlayer: boolean;
}

/**
 * Event payload for movement completion
 */
export interface MovementCompletedEvent {
    readonly type: PlayerEventType.MovementCompleted;
    readonly channelId: string;
    readonly playerId: string;
    readonly finalPosition: GridCoordinate;
}

export interface PlayerAttributesUpdatedEvent {
    readonly type: PlayerEventType.AttributeUpdated;
    readonly channelId: string;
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
