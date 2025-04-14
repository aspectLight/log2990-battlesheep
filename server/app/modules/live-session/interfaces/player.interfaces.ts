import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';

export interface PlayerIdentifier {
    readonly playerId: string;
}

export interface ChannelIdentifier {
    readonly channelId: string;
}

export interface SessionParticipant extends PlayerIdentifier, ChannelIdentifier {}

export interface AttributeModification {
    readonly attributeType?: Attribute;
    readonly attributeModifier?: Attribute;
    readonly attributes?: Record<Attribute, number>;
}

export interface CharacterCreationParams extends PlayerIdentifier, AttributeModification {
    readonly name: string;
    readonly avatar: Avatar;
    readonly attributeModifier: Attribute;
    readonly attributes: Record<Attribute, number>;
}

export interface AbandonmentPlayer extends SessionParticipant {
    readonly hasAbandoned: boolean;
}

export interface AttributeUpdateContext extends SessionParticipant, AttributeModification {
    readonly attributeType: Attribute;
    readonly newValue: number;
}

export interface AttributeUpdateMap extends SessionParticipant {
    readonly updates: Partial<Record<Attribute, number>>;
}

export interface ClientMapping extends SessionParticipant {
    readonly socketId: string;
}

export interface JoinRoomData extends SessionParticipant {}
