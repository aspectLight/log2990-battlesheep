import { PlayerAbandonmentType, PlayerEventType, PositionUpdateType } from '@app/modules/live-session/events/types/player.event-type';
import { GridCoordinate } from '@app/modules/live-session/models/coordinates.model';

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

export interface PlayerEventPayloadMap {
    [PlayerEventType.PositionUpdated]: PlayerPositionUpdatedEvent;
}

export interface PlayerAbandonedEventPayloadMap {
    [PlayerAbandonmentType.PlayerAbandoned]: PlayerAbandonedEvent;
}
