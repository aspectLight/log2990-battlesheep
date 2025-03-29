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
 * Avatar display names for hover tooltips
 */
export const AVATAR_DISPLAY_NAMES: Record<Avatar, string> = {
    [Avatar.BlueArcher]: 'Archer Bleu',
    [Avatar.BluePawn]: 'Pion Bleu',
    [Avatar.BlueWarrior]: 'Guerrier Bleu',
    [Avatar.Dead]: 'Mort',
    [Avatar.GoblinTnt]: 'Gobelin TNT',
    [Avatar.GoblinTorch]: 'Gobelin Torche',
    [Avatar.RedPawn]: 'Pion Rouge',
    [Avatar.RedWarrior]: 'Guerrier Rouge',
    [Avatar.Sheep]: 'Mouton',
    [Avatar.YellowPawn]: 'Pion Jaune',
    [Avatar.YellowWarrior]: 'Guerrier Jaune',
};

/**
 * Avatar lore descriptions
 */
export const AVATAR_LORE: Record<Avatar, string> = {
    [Avatar.BlueArcher]: "Tireur d'élite du royaume bleu, l'archer manie son arc avec précision mortelle à distance.",
    [Avatar.BluePawn]: 'Soldat de base du royaume bleu, loyal et déterminé à protéger son territoire.',
    [Avatar.BlueWarrior]: 'Champion du royaume bleu, ce guerrier est redouté pour sa maîtrise des armes lourdes.',
    [Avatar.Dead]: "Une âme perdue, condamnée à errer entre les mondes. Certains disent qu'elle cherche vengeance.",
    [Avatar.GoblinTnt]: 'Petit mais dangereux, ce gobelin adore faire exploser tout ce qui bouge... et ce qui ne bouge pas aussi.',
    [Avatar.GoblinTorch]: 'Pyromane notoire, ce gobelin utilise sa torche pour semer le chaos et la destruction.',
    [Avatar.RedPawn]: 'Fantassin du royaume rouge, discipliné et prêt à se sacrifier pour la cause.',
    [Avatar.RedWarrior]: "Élite du royaume rouge, sa réputation de brutalité n'est plus à faire sur le champ de bataille.",
    [Avatar.Sheep]: "Ne vous fiez pas à son apparence inoffensive. Ce mouton cache peut-être plus qu'il n'y paraît.",
    [Avatar.YellowPawn]: 'Éclaireur du royaume jaune, rapide et agile, spécialiste des missions de reconnaissance.',
    [Avatar.YellowWarrior]: 'Stratège du royaume jaune, ce guerrier combine intelligence et force brute en combat.',
};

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
