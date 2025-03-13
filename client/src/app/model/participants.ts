import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';

/**
 * @interface BasicLobbyParticipant
 * @description Base representation of a player who has joined a lobby but hasn't completed character creation
 */
export interface BasicLobbyParticipant {
    /** @property Unique identifier */
    readonly id: string;
}

/**
 * @interface CompleteLobbyParticipant
 * @description Representation of a player who has completed character creation
 */
export interface CompleteLobbyParticipant extends BasicLobbyParticipant {
    /** @property Display name of the participant */
    readonly name: string;
    /** @property Visual representation */
    readonly avatar: Avatar;
    /** @property Primary attribute that gets bonuses */
    readonly attributeModifier: Attribute;
    /** @property Initial attribute values */
    readonly attributes: Record<Attribute, number>;
}

/**
 * Union type for a participant in any state
 */
export type LobbyParticipant = BasicLobbyParticipant | CompleteLobbyParticipant;

/**
 * Type guard to check if a participant has completed character creation
 */
export function isCompleteParticipant(participant: LobbyParticipant): participant is CompleteLobbyParticipant {
    return 'name' in participant && 'avatar' in participant && 'attributeModifier' in participant && 'attributes' in participant;
}
