import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';

/**
 * @interface CharacterCreationParams
 * @description Parameters needed to complete character creation
 */
export interface CharacterCreationParams {
    /** @property The ID of the player who is completing character creation */
    readonly playerId: string;
    /** @property Chosen character name */
    readonly name: string;
    /** @property Chosen avatar */
    readonly avatar: Avatar | null;
    /** @property Primary attribute that gets bonuses */
    readonly attributeModifier: Attribute;
    /** @property Initial attribute values for the character */
    readonly attributes: Record<Attribute, number>;
}
