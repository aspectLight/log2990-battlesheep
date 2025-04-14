import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { ItemType } from '@common/enums/item.enum';
import { GridCoordinate } from './coordinates.model';

/**
 * @interface ParticipantInitialState
 * @description Initial state data required to create a participant
 */
export interface ParticipantInitialState {
    /** @property Unique identifier */
    readonly id: string;
    /** @property Display name of the participant */
    readonly name: string;
    /** @property Visual representation */
    readonly avatar: Avatar;
    /** @property Primary attribute that gets bonuses */
    readonly attributeModifier: Attribute;
    /** @property Starting attribute values */
    readonly attributes: Record<Attribute, number>;
}

/**
 * @interface SessionParticipant
 * @description Complete representation of a player in a game session
 */
export interface SessionParticipant {
    /** @property Unique identifier */
    readonly id: string;
    /** @property Display name of the participant */
    readonly name: string;
    /** @property Visual representation */
    readonly avatar: Avatar;

    /** @property Initial position on the map */
    readonly spawnPoint: GridCoordinate;
    /** @property Current position on the map */
    position: GridCoordinate;
    /** @property Primary attribute that gets bonuses */
    readonly attributeModifier: Attribute;

    /** @property Current attribute values */
    attributes: Record<Attribute, number>;
    /** @property Maximum possible attribute values */
    readonly maxAttributes: Record<Attribute, number>;

    /** @property Total combat encounters won */
    readonly combatsWon: number;

    /** @property Whether the player has left the game */
    hasAbandoned: boolean;

    /** @property Number of actions the player has performed by round */
    actionsPerRound: number;

    /** @property Inventory of the player */
    inventory: ItemType[];
}
