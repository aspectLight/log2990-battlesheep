import { PositionDto } from '@common/dtos/position.dto';

import { GridCoordinateDto } from '@common/dtos/board-event.dto';
import { Attribute } from '@common/enums/attribute.enum';

export enum PlayerSocketEvent {
    Abandon = 'player:action:abandon',
    EndTurn = 'player:action:endTurn',
    PositionUpdated = 'player:position:updated',
    AbandonmentUpdated = 'player:abandonment:stateUpdated',
    MoveToPosition = 'player:action:moveToPosition',
    MovementComplete = 'player:movement:complete',
    AttributeUpdated = 'player:attribute:updated',
    ActionsPerRoundChanged = 'player:actions:perRoundChanged',
}

export enum PositionUpdateType {
    CombatRespawn = 'COMBAT_RESPAWN',
    Movement = 'MOVEMENT',
}
export interface PlayerAbandonmentResponseDto {
    readonly channelId: string;
    readonly success: boolean;
    readonly playerId?: string;
}

export interface PlayerEndTurnResponseDto {
    readonly success: boolean;
}

export interface PlayerMovementResponseDto {
    readonly success: boolean;
}

export interface MovementCompletionDto {
    readonly channelId: string;
    readonly playerId: string;
    readonly finalPosition: GridCoordinateDto;
}

export interface PlayerAbandonmentRequestDto {
    readonly playerId: string;
    readonly channelId: string;
}

export interface PlayerEndTurnRequestDto {
    readonly playerId: string;
    readonly channelId: string;
}

export interface PlayerMovementRequestDto {
    readonly channelId: string;
    readonly destination: PositionDto;
}

export interface PlayerAbandonmentEventDto {
    readonly playerId: string;
    readonly channelId: string;
    readonly hasAbandoned: boolean;
}

export interface PlayerPositionEventDto {
    readonly channelId: string;
    readonly playerId: string;
    readonly positionUpdate: GridCoordinateDto;
    readonly updateType: PositionUpdateType;
}

export interface PlayerAttributeUpdatedEventDto {
    readonly channelId: string;
    readonly playerId: string;
    readonly attributeType: Attribute;
    readonly newValue: number;
}

export interface PlayerActionsPerRoundUpdatedEventDto {
    readonly channelId: string;
    readonly playerId: string;
    readonly newValue: number;
}

export type PlayerSocketEventMap = {
    [PlayerSocketEvent.Abandon]: PlayerAbandonmentRequestDto;
    [PlayerSocketEvent.EndTurn]: PlayerEndTurnRequestDto;
    [PlayerSocketEvent.PositionUpdated]: PlayerPositionEventDto;
    [PlayerSocketEvent.AbandonmentUpdated]: PlayerAbandonmentEventDto;
    [PlayerSocketEvent.MoveToPosition]: PlayerMovementRequestDto;
    [PlayerSocketEvent.MovementComplete]: MovementCompletionDto;
    [PlayerSocketEvent.AttributeUpdated]: PlayerAttributeUpdatedEventDto;
    [PlayerSocketEvent.ActionsPerRoundChanged]: PlayerActionsPerRoundUpdatedEventDto;
};
