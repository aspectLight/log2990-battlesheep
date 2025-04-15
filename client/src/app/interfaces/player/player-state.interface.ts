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
    inventory: ItemType[];
}

export interface SessionParticipant extends AttributeParticipant, PositionParticipant, BasePlayerState {
    inventory?: ItemType[];
}

export interface NavigationRequest {
    route: string;
    error?: {
        title: string;
        message: string;
    };
}
