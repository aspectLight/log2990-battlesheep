import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';

/**
 * @interface AvailableCharacterEventDto
 * @description Event data for available characters in a waiting room
 */
export interface AvailableCharacterEventDto {
    /**
     * @property ID of the room
     */
    readonly roomId: string;

    /**
     * @property List of available avatars
     */
    readonly avatars: Avatar[];
}

/**
 * @interface CompleteLobbyParticipantDto
 * @description Complete data for a lobby participant
 */
export interface CompleteLobbyParticipantDto {
    /**
     * @property Unique ID of the participant (socket ID)
     */
    readonly playerId: string;

    /**
     * @property Display name of the participant
     */
    readonly name: string;

    /**
     * @property Avatar of the participant
     */
    readonly avatar: Avatar;

    /**
     * @property Primary attribute that gets bonuses
     */
    readonly attributeModifier: Attribute;

    /**
     * @property Attribute values for the participant
     */
    readonly attributes: Record<Attribute, number>;
}

/**
 * @interface LobbyPlayersChangedEventDto
 * @description Event data for when players in a lobby have changed
 */
export interface LobbyPlayersChangedEventDto {
    /**
     * @property ID of the room
     */
    readonly roomId: string;

    /**
     * @property List of participants in the room
     */
    readonly participants: CompleteLobbyParticipantDto[];

    /**
     * @property Mapping of player names to their socket IDs
     */
    readonly socketIds?: Record<string, string>;
}
