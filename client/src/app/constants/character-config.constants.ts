import { CharacterSessionBuilder } from '@app/interfaces/player.interface';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';

/**
 * Character attribute groupings
 */
export const VITALITY_ATTRIBUTES = [Attribute.Health, Attribute.Speed];
export const COMBAT_ATTRIBUTES = [Attribute.Attack, Attribute.Defense];

/**
 * Available avatar options
 */
export const AVATARS = Object.values(Avatar);

/**
 * Character attribute configuration
 */
export const ATTRIBUTE_BONUS = 2;
export const BASE_ATTRIBUTE_POINTS = 4;

/**
 * Default character configuration
 */
export const NEW_CHARACTER_TEMPLATE: CharacterSessionBuilder = {
    name: '',
    avatar: Avatar.BlueArcher,
    attributes: {
        [Attribute.Health]: BASE_ATTRIBUTE_POINTS,
        [Attribute.Speed]: BASE_ATTRIBUTE_POINTS,
        [Attribute.Attack]: BASE_ATTRIBUTE_POINTS,
        [Attribute.Defense]: BASE_ATTRIBUTE_POINTS,
    },
    attributeModifier: null,
};

export const CHARACTER_NAME_MIN_LENGTH = 3;
export const CHARACTER_NAME_MAX_LENGTH = 10;
/**
 * Character name validation rules
 */
export const CHARACTER_NAME_CONSTRAINTS = {
    minLength: CHARACTER_NAME_MIN_LENGTH,
    maxLength: CHARACTER_NAME_MAX_LENGTH,
    pattern: /^[a-zA-Z0-9-]+$/,
    noSpacesPattern: /^\S*$/,
} as const;

/**
 * Character name constants derived from game metadata
 */

export const CHARACTER_NAME_MIN_LENGTH_ERROR = `Le nom doit comporter au moins ${CHARACTER_NAME_MIN_LENGTH} caractères`;
export const CHARACTER_NAME_MAX_LENGTH_ERROR = `Le nom ne peut pas dépasser ${CHARACTER_NAME_MAX_LENGTH} caractères`;
export const CHARACTER_NAME_INVALID_CHARS_ERROR = 'Le nom ne peut contenir que des lettres, des chiffres, des espaces et des tirets';

/**
 * Form control names
 */
export const CHARACTER_FORM_CONTROLS = {
    name: 'name',
} as const;
