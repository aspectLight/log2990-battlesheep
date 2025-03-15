import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';

/**
 * @interface WaitingRoomPlayerDto
 * @description DTO for player information in a waiting room
 */
export interface WaitingRoomPlayerDto {
    /**
     * @property Unique ID of the player
     */
    readonly id: string;

    /**
     * @property Display name of the player (optional)
     */
    name?: string;

    /**
     * @property Avatar of the player (optional)
     */
    avatar?: Avatar;

    /**
     * @property Primary attribute that gets bonuses (optional)
     */
    attributeModifier?: Attribute;

    /**
     * @property Attribute values for the player (optional)
     */
    attributes?: Record<Attribute, number>;
}
