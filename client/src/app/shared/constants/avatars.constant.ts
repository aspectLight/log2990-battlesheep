import { CharacterSessionBuilder } from '@app/shared/interfaces/sprint2';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { NAME_MAX_LENGTH, NAME_MIN_LENGTH } from './validation/name.constants';

export const AVATARS = Object.values(Avatar);
export const ATTRIBUTE_BONUS = 2;

export const DEFAULT_ATTRIBUTE_VALUE = 4;

export const DEFAULT_CHARACTER: CharacterSessionBuilder = {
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

export const NAME_VALIDATION = {
    minLength: NAME_MIN_LENGTH,
    maxLength: NAME_MAX_LENGTH,
    pattern: /^[a-zA-Z0-9 _-]+$/,
} as const;
