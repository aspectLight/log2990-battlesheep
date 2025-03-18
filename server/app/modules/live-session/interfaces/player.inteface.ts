import { Attribute } from '@common/enums/attribute.enum';
import { Socket } from 'socket.io';
import { EventSubscription } from './event-subscription.interface';

/**
 * @interface PlayerAbandonmentContext
 * @description Context for player abandonment operations
 */
export interface PlayerAbandonmentContext {
    readonly playerId: string;
    readonly channelId: string;
    readonly client: Socket;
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
 * @interface ValidationResult
 * @description Result of validating an abandonment request
 */
export interface ValidationResult {
    readonly isValid: boolean;
    readonly message?: string;
}

/**
 * @interface GameSession
 * @description Represents an active game session with debug mode state
 */
export interface GameSession {
    readonly hostId: string;
    readonly state: {
        debugModeEnabled: boolean;
    };
}

/**
 * @interface DebugModeEvent
 * @description Event payload for debug mode changes
 */
export interface DebugModeEvent {
    readonly channelId: string;
    readonly debugModeEnabled: boolean;
}

/**
 * @interface AttributeUpdateContext
 * @description Context for player attribute update events
 */
export interface AttributeUpdateContext {
    readonly channelId: string;
    readonly playerId: string;
    readonly attributeType: Attribute;
    readonly newValue: number;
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
 * @interface JoinRoomData
 * @description Data for a client joining a room
 */
export interface JoinRoomData {
    readonly channelId: string;
    readonly playerId: string;
}

/**
 * @interface GameSessionRegistry
 * @description Registry of active game sessions
 */
export interface GameSessionRegistry {
    readonly [channelId: string]: GameSession | undefined;
}

/**
 * @interface EventListenerSetupResult
 * @description Result of setting up event listeners
 */
export interface EventListenerSetupResult {
    readonly subscription: EventSubscription;
    readonly eventType: string;
}

export interface GridPosition {
    readonly row: number;
    readonly col: number;
}

/**
 * @interface AbandonmentAttributes
 * @description Attributes for broadcasting abandonment status
 */
export interface PlayerAbandonmentAttributes {
    readonly channelId: string;
    readonly playerId: string;
    readonly attributes: Record<Attribute, number>;
    readonly hasAbandoned: boolean;
}

/**
 * @interface GameValidationResult
 * @description Result of validating an abandonment request
 */
export interface GameValidationResult {
    readonly isValid: boolean;
    readonly message?: string;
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
 * @interface LiveSessionState
 * @description Represents an active game session with debug mode state
 */
export interface LiveSessionDebugState {
    readonly hostId: string;
    readonly state: {
        debugModeEnabled: boolean;
    };
}
