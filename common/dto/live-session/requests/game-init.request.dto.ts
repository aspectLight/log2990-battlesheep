import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';

/**
 * Participant initial state data transfer object
 *
 * Represents the starting state of a player when a game is initialized.
 * Contains all player attributes and characteristics needed to start the game.
 */
export interface ParticipantInitialStateDto {
    /**
     * Unique identifier for the player
     */
    readonly id: string;

    /**
     * The display name of the player
     */
    readonly name: string;

    /**
     * The player's chosen avatar representation
     */
    readonly avatar: Avatar;

    /**
     * The player's primary attribute modifier
     * Affects gameplay mechanics specific to this attribute
     */
    readonly attributeModifier: Attribute;

    /**
     * Mapping of attribute types to their initial numeric values
     */
    readonly attributes: Record<Attribute, number>;
}

/**
 * Game initialization request payload
 *
 * Contains all necessary information to initialize a new game session.
 * Defines the game template, participants, and starting conditions.
 */
export interface GameInitializationRequestDto {
    /**
     * Unique identifier for the game room/channel
     */
    readonly roomId: string;

    /**
     * Identifier for the game template to use
     * References a specific game configuration from the database
     */
    readonly gameTemplateId: string;

    /**
     * Identifier for the player who is hosting the game
     */
    readonly hostId: string;

    /**
     * Initial state for all participants in the game
     */
    readonly participantsInitialState: ParticipantInitialStateDto[];
}
