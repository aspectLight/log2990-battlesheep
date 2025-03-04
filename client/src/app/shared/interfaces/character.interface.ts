import { Attribute } from '@shared/enums/attribute.enum';
import { Avatar } from '@shared/enums/avatar.enum';

export interface CharacterCreation {
    name: string;
    attributes: Record<Attribute, number>;
    avatar: Avatar;
    attributeModifier: Attribute | null;
}
