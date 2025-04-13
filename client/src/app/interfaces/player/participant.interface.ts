import { GridCoordinate, Position } from '@app/interfaces/core/coordinate.interface';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';

export interface BaseParticipant {
    id: string;
    name: string;
}

export interface AvatarParticipant extends BaseParticipant {
    avatar: Avatar;
}

export interface AttributeParticipant extends BaseParticipant {
    attributes: Record<Attribute, number>;
}

export interface PositionParticipant extends BaseParticipant {
    position: Position | GridCoordinate;
}

export interface CompleteParticipant extends AvatarParticipant, AttributeParticipant {
    attributeModifier: Attribute;
}

export interface SimplePlayer extends AvatarParticipant, PositionParticipant {}

export interface BaseLobbyParticipant {
    readonly id: string;
}

export interface BasicLobbyParticipant extends BaseLobbyParticipant {}

export interface CompleteLobbyParticipant extends CompleteParticipant {}

export interface ParticipantDto extends CompleteParticipant {
    playerId?: string;
}
