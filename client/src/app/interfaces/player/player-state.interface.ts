import { Position } from '@app/interfaces/core/coordinate.interface';
import { Attribute } from '@common/enums/attribute.enum';
import { AttributeParticipant, CompleteParticipant, PositionParticipant } from './participant.interface';

export interface Player extends CompleteParticipant, PositionParticipant {
    spawnPoint: Position;
    maxAttributes: Record<Attribute, number>;
    combatsWon: number;
    hasAbandoned: boolean;
    actionsPerRound: number;
}

export interface SessionParticipant extends AttributeParticipant, PositionParticipant {
    hasAbandoned: boolean;
}

export interface NavigationRequest {
    route: string;
    error?: {
        title: string;
        message: string;
    };
}
