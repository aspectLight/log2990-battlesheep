import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';

export interface CompleteCharacterCreationRequestDto {
    /**
     * @property ID of the room to join
     */
    readonly roomId: string;

    /**
     * @property Display name for the player
     */
    readonly playerName: string;

    /**
     * @property Avatar for the player
     */
    readonly playerAvatar: Avatar;

    /**
     * @property Primary attribute that gets bonuses
     */
    readonly attributeModifier: Attribute;

    /**
     * @property Attribute values for the player
     */
    readonly attributes: Record<Attribute, number>;
}
