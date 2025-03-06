import { Attribute } from '@app/shared/enums/attribute.enum';
import { Avatar } from '@app/shared/enums/avatar.enum';
import { CharacterCreation } from '@app/shared/interfaces/character.interface';

export const AVATARS = Object.values(Avatar);
export const ATTRIBUTE_BONUS = 2;

export const DEFAULT_ATTRIBUTE_VALUE = 4;

export const DEFAULT_CHARACTER: CharacterCreation = {
    name: '',
    avatar: Avatar.BlueArcher,
    attributes: {
        [Attribute.Health]: DEFAULT_ATTRIBUTE_VALUE,
        [Attribute.Speed]: DEFAULT_ATTRIBUTE_VALUE,
        [Attribute.Attack]: DEFAULT_ATTRIBUTE_VALUE,
        [Attribute.Defense]: DEFAULT_ATTRIBUTE_VALUE,
    },
    attributeModifier: null,
};
