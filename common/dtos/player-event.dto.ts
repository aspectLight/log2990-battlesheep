import { PositionDto } from '@common/dtos/position.dto';

import { GridCoordinateDto } from '@common/dtos/board-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { ItemType } from '@common/enums/item.enum';

export enum PlayerSocketEvent {
    Abandon = 'player:action:abandon',
    EndTurn = 'player:action:endTurn',
    PositionUpdated = 'player:position:updated',
    AbandonmentUpdated = 'player:abandonment:stateUpdated',
    MoveToPosition = 'player:action:moveToPosition',
    MovementComplete = 'player:movement:complete',
    AttributeUpdated = 'player:attribute:updated',
    ActionsPerRoundChanged = 'player:actions:perRoundChanged',
    ItemPickup = 'player:item:pickup',
    InventoryFull = 'player:inventory:full',
    InventoryChoice = 'player:inventory:choice',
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

export interface PlayerItemPickupEventDto {
    readonly channelId: string;
    readonly playerId: string;
    readonly itemType: ItemType;
    readonly position: GridCoordinateDto;
}

export interface PlayerInventoryFullEventDto {
    readonly channelId: string;
    readonly playerId: string;
    readonly currentItems: ItemType[];
    readonly newItemType: ItemType;
    readonly position: GridCoordinateDto;
}

export interface InventoryChoiceResponseDto {
    readonly channelId: string;
    readonly playerId: string;
    readonly itemToDiscard: ItemType;
    readonly position: GridCoordinateDto;
}

export interface PlayerInventoryChoiceRequestDto {
    readonly channelId: string;
    readonly itemToDiscard: ItemType;
    readonly position: GridCoordinateDto;
    readonly playerId: string;
}

export interface PlayerInventoryChoiceResponseDto {
    readonly channelId: string;
    readonly playerId: string;
    readonly updatedItems: ItemType[];
    readonly success: boolean;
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
    [PlayerSocketEvent.ItemPickup]: PlayerItemPickupEventDto;
    [PlayerSocketEvent.InventoryFull]: PlayerInventoryFullEventDto;
    [PlayerSocketEvent.InventoryChoice]: PlayerInventoryChoiceRequestDto;
};
