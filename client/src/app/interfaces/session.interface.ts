import { FormControl } from '@angular/forms';
import { ConnectionState, RoomEventType } from '@app/enums/connection.enum';
import { WaitingRoomError } from '@app/enums/session.enum';
import { CompleteLobbyParticipant } from '@app/models/participants';
import { RoomFailureReason } from '@common/dtos/room-event.dto';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';

export interface AccessCodeConfig {
    readonly length: number;
    readonly pattern: RegExp;
}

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

export interface JoinGameForm {
    readonly [key: string]: FormControl<string>;
}

export interface JoinGameResponse {
    readonly success: boolean;
    readonly accessCode: string;
    readonly joinedRoom?: boolean;
}

export interface JoinGameState {
    readonly error: string | null;
    errorReason?: RoomFailureReason;
}

export interface VerifyAccessCodeResponse {
    readonly isValid: boolean;
    readonly accessCode?: string;
    readonly reason?: string;
}

export interface WaitingRoomPageState {
    isStartingGame: boolean;
    error: WaitingRoomError | null;
    isLeavingRoom: boolean;
}

export interface ConnectionStatus {
    readonly state: ConnectionState;
    readonly errorMessage?: string;
}

export interface ConnectionUIState {
    readonly isConnected: boolean;
    readonly isConnecting: boolean;
}

export interface RoomCreationParams {
    readonly hostName: string;
    readonly hostAvatar: Avatar;
    readonly attributeModifier: Attribute;
    readonly attributes: Record<Attribute, number>;
    readonly gameId: string;
}

export interface ParticipantDto {
    readonly playerId: string;
    readonly name: string;
    readonly avatar: Avatar;
    readonly attributeModifier: Attribute;
    readonly attributes: Record<Attribute, number>;
}

export interface LobbyState {
    readonly players: CompleteLobbyParticipant[];
    readonly currentPlayerId: string | null;
    readonly hostId: string | null;
    readonly roomId: string | null;
    readonly isConnected: boolean;
    readonly accessCode: string | null;
    readonly errorCode: RoomFailureReason | null;
}

export interface RoomEvent<T = void> {
    type: RoomEventType;
    data?: T;
}
