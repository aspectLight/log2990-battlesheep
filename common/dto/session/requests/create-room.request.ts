import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';

/**
 * @interface CreateRoomRequestDto
 * @description DTO for creating a new waiting room
 */
export interface CreateRoomRequestDto {
    /**
     * @property ID of the game template to use
     */
    readonly gameTemplateId: string;

    /**
     * @property Display name for the host
     */
    readonly hostName: string;

    /**
     * @property Avatar for the host
     */
    readonly hostAvatar: Avatar;

    /**
     * @property Primary attribute that gets bonuses
     */
    readonly attributeModifier: Attribute;

    /**
     * @property Attribute values for the host
     */
    readonly attributes: Record<Attribute, number>;
}
