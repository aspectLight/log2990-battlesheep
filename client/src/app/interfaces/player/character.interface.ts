import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';

export interface BaseCharacterAttributes {
    attributes: Record<Attribute, number>;
}

export interface CharacterCreationParams extends BaseCharacterAttributes {
    readonly playerId: string;
    readonly name: string;
    readonly avatar: Avatar | null;
    readonly attributeModifier: Attribute;
}

export interface CharacterSessionBuilder {
    name: string;
    attributes: Record<Attribute, number>;
    avatar: Avatar | null;
    attributeModifier: Attribute | null;
}

export interface AttributeMap {
    [Attribute.Health]: number;
    [Attribute.Speed]: number;
    [Attribute.Attack]: number;
    [Attribute.Defense]: number;
}
