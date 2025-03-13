import { StartGameFailureReason } from '@common/dto/session/waiting-room.event-type';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';

/**
 * Parameters required to create a room
 */
export interface RoomCreationParams {
    /** Host's display name */
    readonly hostName: string;
    /** Host's avatar selection */
    readonly hostAvatar: Avatar;
    /** Host's primary attribute */
    readonly attributeModifier: Attribute;
    /** Host's attribute values */
    readonly attributes: Record<Attribute, number>;
    /** ID of the game template to use */
    readonly gameId: string;
}

/**
 * Result of attempting to start a game
 */
export interface StartGameResult {
    /** Whether the game was successfully started */
    readonly success: boolean;
    /** Reason for failure if the game could not be started */
    readonly reason?: StartGameFailureReason;
}

/**
 * Parameters for leaving a room
 */
export interface LeaveRoomParams {
    /** ID of the room to leave */
    readonly roomId: string;
    /** ID of the player who is leaving */
    readonly playerId: string;
}

/**
 * Parameters required for host character creation
 */
export interface HostCreationParams {
    /** Display name for the host */
    readonly name: string;
    /** Avatar for the host */
    readonly avatar: Avatar;
    /** Primary attribute that gets bonuses */
    readonly attributeModifier: Attribute;
    /** Attribute values for the host */
    readonly attributes: Record<Attribute, number>;
}

/**
 * DTO representation of a participant from socket events
 */
export interface ParticipantDto {
    /** Display name of the participant */
    readonly name: string;
    /** Visual representation */
    readonly avatar: Avatar;
    /** Primary attribute that gets bonuses */
    readonly attributeModifier: Attribute;
    /** Initial attribute values */
    readonly attributes: Record<Attribute, number>;
}
