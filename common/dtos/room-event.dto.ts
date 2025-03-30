/**
 * This file contains all interfaces, enums, and type mappings related to game events.
 * We prefer keeping all event-related types in a single centralized file for easier
 * understanding and maintenance of our event system, rather than separating DTOs and
 * enums into different files. This approach makes it simpler to understand the entire
 * event flow without switching between multiple files.
 *
 * If this file becomes too large to maintain effectively, we may consider splitting
 * it into more focused modules.
 */

import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';

export enum RoomEndReason {
    HostLeft = 'host_left',
    PlayerLeft = 'player_left',
    AdminLeft = 'admin_left',
    PlayerKicked = 'player_kicked',
}

export enum RoomFailureReason {
    RoomNotFound = 'room_not_found',
    RoomFull = 'room_full',
    NotAdmin = 'not_admin',
    ServerError = 'server_error',
    PlayerAlreadyInRoom = 'player_already_in_room',
    RoomLocked = 'room_locked',
    AvatarAlreadyClaimed = 'avatar_already_claimed',
    Unauthorized = 'unauthorized',
    GameAlreadyStarted = 'game_already_started',
}

export enum StartGameFailureReason {
    NotAdmin = 'not_admin',
    NotEnoughPlayers = 'not_enough_players',
    TooManyPlayers = 'too_many_players',
    RoomNotFound = 'room_not_found',
    TransitionFailed = 'transition_failed',
    ServerError = 'server_error',
    InitializationFailed = 'initialization_failed',
}

export interface AdminLeftNotificationDto {
    readonly roomId: string;
}

export interface GameStartedNotificationDto {
    readonly roomId: string;
}

export interface PlayerKickedNotificationDto {
    readonly roomId: string;
    readonly playerId: string;
    readonly players?: WaitingRoomPlayerDto[];
}

export interface AdminLeftNotificationDto {
    readonly roomId: string;
    readonly playerId: string;
}

export interface RoomLockStatusChangedDto {
    readonly roomId: string;
    readonly isLocked: boolean;
}

export interface RoomFullEventDto {
    readonly roomId: string;
    readonly maxPlayers: number;
    readonly currentPlayers: number;
}

export interface AvailableCharacterEventDto {
    readonly roomId: string;
    readonly avatars: Avatar[];
}

export interface CompleteLobbyParticipantDto {
    readonly playerId: string;
    readonly name: string;
    readonly avatar: Avatar;
    readonly attributeModifier: Attribute;
    readonly attributes: Record<Attribute, number>;
}

export interface LobbyPlayersChangedEventDto {
    readonly roomId: string;
    readonly participants: CompleteLobbyParticipantDto[];
    readonly socketIds?: Record<string, string>;
}

export interface JoinRoomRequestDto {
    readonly roomId: string;
    readonly accessCode: string;
}

export interface KickPlayerRequestDto {
    readonly roomId: string;
    readonly playerId: string;
}

export interface StartLiveSessionRequestDto {
    readonly roomId: string;
}

export interface ToggleRoomLockRequestDto {
    readonly roomId: string;
}

export interface RoomCreatedResponseDto {
    readonly roomId: string;
}

export interface RoomJoinedResponseDto {
    readonly isJoined: boolean;
    readonly reason?: RoomFailureReason;
    readonly hostId?: string;
    readonly players?: WaitingRoomPlayerDto[];
}

export interface CreateRoomRequestDto {
    readonly gameTemplateId: string;
    readonly hostName: string;
    readonly hostAvatar: Avatar | null;
    readonly attributeModifier: Attribute;
    readonly attributes: Record<Attribute, number>;
}

export interface LeaveRoomRequestDto {
    readonly roomId: string;
    readonly playerId: string;
}

export interface CompleteCharacterCreationRequestDto {
    readonly roomId: string;
    readonly playerName: string;
    readonly playerAvatar: Avatar | null;
    readonly attributeModifier: Attribute;
    readonly attributes: Record<Attribute, number>;
}

export interface KickPlayerRequestDto {
    readonly roomId: string;
    readonly playerId: string;
}

export interface WaitingRoomPlayerDto {
    readonly id: string;
    name?: string;
    avatar?: Avatar;
    attributeModifier?: Attribute;
    attributes?: Record<Attribute, number>;
}

export interface StartLiveSessionResponseDto {
    readonly success: boolean;
    readonly reason?: StartGameFailureReason;
}

export interface LeaveRoomResponseDto {
    readonly success: boolean;
}

export interface ToggleRoomLockResponseDto {
    readonly success: boolean;
    readonly isLocked: boolean;
}

export interface VerifyAccessCodeResponseDto {
    readonly isValid: boolean;
    readonly roomId?: string;
    readonly playerCount?: number;
    readonly pendingPlayerCount?: number;
    readonly maxPlayers?: number;
    readonly hasCapacity?: boolean;
    readonly isLocked?: boolean;
    readonly reason?: RoomFailureReason;
}

export interface PlayerKickedResponseDto {
    readonly success: boolean;
    readonly playerId: string;
}

export interface VerifyAccessCodeRequestDto {
    readonly accessCode: string;
}

export interface ClaimAvatarRequestDto {
    readonly roomId: string;
    readonly playerAvatar: Avatar;
}

export interface ClaimAvatarResponseDto {
    readonly success: boolean;
    readonly reason?: RoomFailureReason;
}

export interface AvatarClaimCountChangedDto {
    readonly roomId: string;
    readonly avatars: Avatar[];
}

export enum WaitingRoomEvent {
    CreateRoom = 'waiting-room:create',
    JoinRoom = 'waiting-room:join',
    LeaveRoom = 'waiting-room:leave',
    KickPlayer = 'waiting-room:kick-player',
    VerifyAccessCode = 'waiting-room:verify-access-code',
    PlayerLeftNotification = 'waiting-room:player-left-notification',
    AdminLeftNotification = 'waiting-room:admin-left-notification',
    PlayerKickedNotification = 'waiting-room:player-kicked-notification',
    CompleteCharacterCreation = 'waiting-room:complete-character-creation',
    StartLiveSession = 'waiting-room:start-live-session',
    GameStartedNotification = 'waiting-room:game-started-notification',
    AvailableCharactersChanged = 'waiting-room:available-characters-changed',
    PlayersChanged = 'waiting-room:players-changed',
    LockRoom = 'waiting-room:lock-room',
    UnlockRoom = 'waiting-room:unlock-room',
    RoomLockStatusChanged = 'waiting-room:room-lock-status-changed',
    RoomFull = 'waiting-room:room-full',
    ClaimAvatar = 'waiting-room:claim-avatar',
    AvatarClaimCountChanged = 'waiting-room:avatar-claim-count-changed',
}

export interface WaitingRoomEventMap {
    [WaitingRoomEvent.CreateRoom]: CreateRoomRequestDto;
    [WaitingRoomEvent.JoinRoom]: JoinRoomRequestDto;
    [WaitingRoomEvent.LeaveRoom]: LeaveRoomRequestDto;
    [WaitingRoomEvent.KickPlayer]: KickPlayerRequestDto;
    [WaitingRoomEvent.VerifyAccessCode]: VerifyAccessCodeRequestDto;
    [WaitingRoomEvent.CompleteCharacterCreation]: CompleteCharacterCreationRequestDto;
    [WaitingRoomEvent.StartLiveSession]: StartLiveSessionRequestDto;
    [WaitingRoomEvent.GameStartedNotification]: GameStartedNotificationDto;
    [WaitingRoomEvent.AvailableCharactersChanged]: AvailableCharacterEventDto;
    [WaitingRoomEvent.PlayersChanged]: LobbyPlayersChangedEventDto;
    [WaitingRoomEvent.PlayerLeftNotification]: AdminLeftNotificationDto;
    [WaitingRoomEvent.AdminLeftNotification]: AdminLeftNotificationDto;
    [WaitingRoomEvent.PlayerKickedNotification]: PlayerKickedNotificationDto;
    [WaitingRoomEvent.LockRoom]: ToggleRoomLockRequestDto;
    [WaitingRoomEvent.UnlockRoom]: ToggleRoomLockRequestDto;
    [WaitingRoomEvent.RoomLockStatusChanged]: RoomLockStatusChangedDto;
    [WaitingRoomEvent.RoomFull]: RoomFullEventDto;
    [WaitingRoomEvent.ClaimAvatar]: ClaimAvatarRequestDto;
    [WaitingRoomEvent.AvatarClaimCountChanged]: AvatarClaimCountChangedDto;
}

export interface WaitingRoomResponseMap {
    [WaitingRoomEvent.StartLiveSession]: StartLiveSessionResponseDto;
    [WaitingRoomEvent.CreateRoom]: RoomCreatedResponseDto;
    [WaitingRoomEvent.JoinRoom]: RoomJoinedResponseDto;
    [WaitingRoomEvent.KickPlayer]: PlayerKickedResponseDto;
    [WaitingRoomEvent.VerifyAccessCode]: VerifyAccessCodeResponseDto;
    [WaitingRoomEvent.LockRoom]: ToggleRoomLockResponseDto;
    [WaitingRoomEvent.UnlockRoom]: ToggleRoomLockResponseDto;
    [WaitingRoomEvent.ClaimAvatar]: ClaimAvatarResponseDto;
    [WaitingRoomEvent.AvatarClaimCountChanged]: AvatarClaimCountChangedDto;
}
