import { GameLobby } from '@app/modules/live-session/models/lobby';
import { RoomFailureReason, RoomJoinedResponseDto, WaitingRoomPlayerDto } from '@common/dtos/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';
import { EventSubscription } from './event-subscription.interface';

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
    readonly avatar: Avatar;
    /** @property Primary attribute that gets bonuses */
    readonly attributeModifier: Attribute;
    /** @property Initial attribute values for the character */
    readonly attributes: Record<Attribute, number>;
}

/**
 * @interface ValidationResult
 * @description Result of validating a player and session for character creation
 */
export interface ValidationResult {
    readonly isValid: boolean;
    readonly response?: RoomJoinedResponseDto;
    readonly lobby?: GameLobby;
}

export interface MovementValidationResult {
    readonly isValid: boolean;
    readonly message?: string;
}

/**
 * @interface CharacterCreationResult
 * @description Result of a character creation operation
 */
export interface CharacterCreationResult {
    readonly success: boolean;
}

/**
 * @interface BroadcastStateResult
 * @description Result of broadcasting updated state to clients
 */
export interface BroadcastStateResult {
    readonly success: boolean;
    readonly lobby?: GameLobby;
    readonly playerDtos?: WaitingRoomPlayerDto[];
}

/**
 * @interface SessionPlayerValidationParams
 * @description Parameters for validating a player in a session
 */
export interface SessionPlayerValidationParams {
    readonly roomId: string;
    readonly playerId: string;
    readonly playerAvatar: Avatar;
}

/**
 * @interface ErrorResponseParams
 * @description Parameters for creating a standard error response
 */
export interface ErrorResponseParams {
    readonly roomId: string;
    readonly playerId: string;
    readonly reason: RoomFailureReason;
    readonly message: string;
}

/**
 * @interface ClientMapping
 * @description Parameters for client-to-player-to-channel mapping
 */
export interface ClientMapping {
    readonly socketId: string;
    readonly playerId: string;
    readonly channelId: string;
}

/**
 * @interface DisconnectionContext
 * @description Context for player disconnection operations
 */
export interface DisconnectionContext {
    readonly socketId: string;
    readonly playerId: string;
    readonly channelId: string;
}

/**
 * @interface AbandonmentAttributes
 * @description Attributes for broadcasting abandonment status
 */
export interface AbandonmentAttributes {
    readonly channelId: string;
    readonly playerId: string;
    readonly attributes: Record<Attribute, number>;
    readonly hasAbandoned: boolean;
}

/**
 * @interface PlayerAbandonedEvent
 * @description Event emitted when a player abandons the game
 */
export interface PlayerAbandonedEvent {
    readonly playerId: string;
    readonly channelId: string;
}

/**
 * @interface JoinRoomData
 * @description Data for a client joining a room
 */
export interface JoinRoomData {
    readonly channelId: string;
    readonly playerId: string;
}

/**
 * @interface GameSession
 * @description Represents an active game session
 */
export interface GameSessionPlayerId {
    readonly participants: {
        readonly id: string;
    }[];
}

/**
 * @interface GameSessionRegistry
 * @description Registry of active game sessions
 */
export interface GameSessionRegistry {
    readonly [channelId: string]: GameSessionPlayerId | undefined;
}

/**
 * @interface EventListenerSetupResult
 * @description Result of setting up event listeners
 */
export interface EventListenerSetupResult {
    readonly subscription: EventSubscription;
    readonly eventType: string;
}
