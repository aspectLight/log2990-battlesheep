import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';

export enum RoomEndReason {
    HostLeft = 'HOST_LEFT',
    PlayerLeft = 'PLAYER_LEFT',
    AdminLeft = 'ADMIN_LEFT',
    PlayerKicked = 'PLAYER_KICKED',
}

export enum RoomFailureReason {
    RoomNotFound = 'ROOM_NOT_FOUND',
    RoomFull = 'ROOM_FULL',
    NotAdmin = 'NOT_ADMIN',
    ServerError = 'SERVER_ERROR',
    PlayerAlreadyInRoom = 'PLAYER_ALREADY_IN_ROOM',
    RoomLocked = 'ROOM_LOCKED',
    AvatarAlreadyClaimed = 'AVATAR_ALREADY_CLAIMED',
    Unauthorized = 'UNAUTHORIZED',
    GameAlreadyStarted = 'GAME_ALREADY_STARTED',
}

export enum StartGameFailureReason {
    NotAdmin = 'NOT_ADMIN',
    NotEnoughPlayers = 'NOT_ENOUGH_PLAYERS',
    TooManyPlayers = 'TOO_MANY_PLAYERS',
    RoomNotFound = 'ROOM_NOT_FOUND',
    TransitionFailed = 'TRANSITION_FAILED',
    ServerError = 'SERVER_ERROR',
    InitializationFailed = 'INITIALIZATION_FAILED',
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
