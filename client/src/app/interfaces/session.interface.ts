import { FormControl } from '@angular/forms';
import { WaitingRoomError } from '@app/constants/game-session.constants';
import { ConnectionState, RoomEventType } from '@app/enums/connection.enum';
import { CompleteLobbyParticipant } from '@app/models/participants';
import { RoomFailureReason, StartGameFailureReason } from '@common/dtos/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';

/**
 * Interface for access code configuration
 */
export interface AccessCodeConfig {
    readonly length: number;
    readonly pattern: RegExp;
}

/**
 * Interface for notification messages
 */
export interface NotificationMessage {
    type: string;
    title: string;
    message: string;
    dismissable?: boolean;
    modal?: boolean;
    confirmable?: boolean;
    confirmText?: string;
    cancelText?: string;
    onConfirm?: () => void;
    onCancel?: () => void;
}

/**
 * Interface for join game form
 */
export interface JoinGameForm {
    readonly [key: string]: FormControl<string>;
}

/**
 * Interface for join game response
 */
export interface JoinGameResponse {
    readonly success: boolean;
    readonly accessCode: string;
    readonly joinedRoom?: boolean;
}

/**
 * Interface for join game state
 */
export interface JoinGameState {
    readonly error: string | null;
    errorReason?: RoomFailureReason;
}

/**
 * Response from access code verification
 */
export interface VerifyAccessCodeResponse {
    readonly isValid: boolean;
    readonly accessCode?: string;
    readonly reason?: string;
}

/**
 * Interface for waiting room page state
 */
export interface WaitingRoomPageState {
    isStartingGame: boolean;
    error: WaitingRoomError | null;
    isLeavingRoom: boolean;
}

/**
 * Interface for connection status
 */
export interface ConnectionStatus {
    readonly state: ConnectionState;
    readonly errorMessage?: string;
}

/**
 * Interface for loading state
 */
export interface LoadingState {
    readonly isLoading: boolean;
}

/**
 * Interface for connection UI state
 */
export interface ConnectionUIState {
    readonly isConnected: boolean;
    readonly isConnecting: boolean;
}

/**
 * Interface for room creation parameters
 */
export interface RoomCreationParams {
    readonly hostName: string;
    readonly hostAvatar: Avatar;
    readonly attributeModifier: Attribute;
    readonly attributes: Record<Attribute, number>;
    readonly gameId: string;
}

/**
 * Interface for start game result
 */
export interface StartGameResult {
    readonly success: boolean;
    readonly reason?: StartGameFailureReason;
}

/**
 * Interface for leave room parameters
 */
export interface LeaveRoomParams {
    readonly roomId: string;
    readonly playerId: string;
}

/**
 * Interface for host creation parameters
 */
export interface HostCreationParams {
    readonly name: string;
    readonly avatar: Avatar;
    readonly attributeModifier: Attribute;
    readonly attributes: Record<Attribute, number>;
}

/**
 * Interface for participant DTO
 */
export interface ParticipantDto {
    readonly playerId: string;
    readonly name: string;
    readonly avatar: Avatar;
    readonly attributeModifier: Attribute;
    readonly attributes: Record<Attribute, number>;
}

/**
 * Interface for lobby state
 */
export interface LobbyState {
    readonly players: CompleteLobbyParticipant[];
    readonly currentPlayerId: string | null;
    readonly hostId: string | null;
    readonly roomId: string | null;
    readonly isConnected: boolean;
    readonly accessCode: string | null;
    readonly errorCode: RoomFailureReason | null;
}

/**
 * Interface for room events
 */
export interface RoomEvent<T = void> {
    type: RoomEventType;
    data?: T;
}
