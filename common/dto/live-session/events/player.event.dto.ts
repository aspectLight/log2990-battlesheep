import { Attribute } from '@common/enums/attribute.enum';
import { GridCoordinate } from './world-grid.event.dto';

export enum PositionUpdateType {
    CombatRespawn = 'COMBAT_RESPAWN',
    Movement = 'MOVEMENT',
}

export interface PlayerAbandonmentEventDto {
    readonly playerId: string;
    readonly channelId: string;
    readonly attributes: Record<Attribute, number>;
    readonly hasAbandoned: boolean;
}

export interface PlayerPositionEventDto {
    readonly channelId: string;
    readonly playerId: string;
    readonly positionUpdate: GridCoordinate;
    readonly updateType: PositionUpdateType;
}

export interface PlayerPossibleMovesDto {
    readonly channelId: string;
    readonly playerId: string;
    readonly possiblePositions: GridCoordinate[];
}

export interface PlayerMovementCompletedEventDto {
    readonly channelId: string;
    readonly playerId: string;
    readonly finalPosition: GridCoordinate;
    readonly remainingMovementPoints: number;
}

export interface PlayerAttributeUpdatedEventDto {
    readonly channelId: string;
    readonly playerId: string;
    readonly attributeType: Attribute;
    readonly newValue: number;
}
