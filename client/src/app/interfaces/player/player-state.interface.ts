import { Position } from '@app/interfaces/core/coordinate.interface';
import { Attribute } from '@common/enums/attribute.enum';
import { ItemType } from '@common/enums/item.enum';
import { AttributeParticipant, CompleteParticipant, PositionParticipant } from './participant.interface';

export interface BasePlayerState {
    hasAbandoned: boolean;
}

export interface Player extends CompleteParticipant, PositionParticipant, BasePlayerState {
    spawnPoint: Position;
    maxAttributes: Record<Attribute, number>;
    combatsWon: number;
    actionsPerRound: number;
}

export interface SessionParticipant extends AttributeParticipant, PositionParticipant, BasePlayerState {
    inventory?: ItemType[];
}

/**
 * Navigation request interface primarily used for testing purposes
 */
export interface NavigationRequest {
    route: string;
    error?: {
        title: string;
        message: string;
    };
}
