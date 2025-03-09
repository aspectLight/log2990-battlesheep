import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';

export enum WaitingRoomEvent {
    CreateRoom = 'waiting-room:create',
    JoinRoom = 'waiting-room:join',
    LeaveRoom = 'waiting-room:leave',
    RoomCreated = 'waiting-room:created',
    RoomJoined = 'waiting-room:joined',
    RoomLeft = 'waiting-room:left',
    RoomEnded = 'waiting-room:ended',
    VerifyAccessCode = 'waiting-room:verify-access',
    WatchRoom = 'waiting-room:watch',
    RoomStatusUpdated = 'waiting-room:status-updated',
    RemovePlayer = 'waiting-room:remove-player',
    PlayerRemoved = 'waiting-room:player-removed',
    GetRoomPlayers = 'waiting-room:get-players',
    RoomPlayersInfo = 'waiting-room:players-info',
    StartGame = 'waiting-room:start-game',
    GameStarting = 'waiting-room:game-starting',
}

export interface WaitingRoom {
    hostId: string;
    adminId: string;
    players: WaitingRoomPlayerDto[];
    maxPlayers: number;
}

export interface WaitingRoomStateDto {
    readonly roomId?: string;
    readonly players: WaitingRoomPlayerDto[];
    readonly isHost: boolean;
    readonly hostId: string;
}

export interface WaitingRoomPlayerDto {
    readonly id: string;
    readonly name: string;
    readonly avatar: Avatar;
    readonly attributeModifier: Attribute;
    readonly attributes: Record<Attribute, number>;
}

export interface CreateRoomRequest {
    readonly hostName: string;
    readonly hostAvatar: Avatar;
    readonly attributeModifier: Attribute;
    readonly attributes: Record<Attribute, number>;
    readonly gameId: string;
}

export interface RoomCreatedResult {
    readonly roomId: string;
    readonly player: WaitingRoomPlayerDto;
}

export interface JoinRoomRequest {
    readonly roomId: string;
    readonly playerName: string;
    readonly playerAvatar: Avatar;
    readonly attributeModifier: Attribute;
    readonly attributes: Record<Attribute, number>;
}

export enum RoomFailureReason {
    RoomNotFound = 'ROOM_NOT_FOUND',
    RoomFull = 'ROOM_FULL',
}

export interface RoomJoinedResult {
    readonly isJoined: boolean;
    readonly players?: WaitingRoomPlayerDto[];
    readonly reason?: RoomFailureReason;
    readonly hostId?: string;
}

export interface LeaveRoomRequest {
    readonly roomId: string;
    readonly playerId: string;
}

export interface RoomLeftResult {
    readonly playerId: string;
    readonly players: WaitingRoomPlayerDto[];
}

export enum RoomEndReason {
    AdminLeft = 'ADMIN_LEFT',
    RoomFull = 'ROOM_FULL',
    RoomDisabled = 'ROOM_DISABLED',
    PlayerRemoved = 'PLAYER_REMOVED',
}

export interface RoomEndedResult {
    readonly reason: RoomEndReason;
}

export interface VerifyAccessCodeRequest {
    readonly accessCode: string;
}

export interface AccessCodeVerifiedResult {
    readonly isValid: boolean;
    readonly reason?: RoomFailureReason;
    readonly accessCode?: string;
}

export interface WatchRoomRequest {
    readonly roomId: string;
}

export interface RoomStatusResult {
    readonly isActive: boolean;
    readonly isFull: boolean;
    readonly reason?: RoomEndReason;
}

export interface RemovePlayerRequest {
    readonly roomId: string;
    readonly playerId: string;
    readonly adminId: string;
}

export interface PlayerRemovedResult {
    readonly success: boolean;
    readonly playerId: string;
    readonly players: WaitingRoomPlayerDto[];
}

export interface GetRoomPlayersRequest {
    readonly roomId: string;
}

export interface RoomPlayersInfoResult {
    readonly players: WaitingRoomPlayerDto[];
}

export enum StartGameFailureReason {
    RoomNotFound = 'ROOM_NOT_FOUND',
    NotAdmin = 'NOT_ADMIN',
    InsufficientPlayers = 'INSUFFICIENT_PLAYERS',
    IncompletePlayerCount = 'INCOMPLETE_PLAYER_COUNT',
    GameCreationFailed = 'GAME_CREATION_FAILED',
}

export interface StartGameRequest {
    readonly roomId: string;
}

export interface StartGameResult {
    readonly success: boolean;
    readonly reason?: StartGameFailureReason;
}

export interface WaitingRoomRequestMap {
    [WaitingRoomEvent.CreateRoom]: CreateRoomRequest;
    [WaitingRoomEvent.JoinRoom]: JoinRoomRequest;
    [WaitingRoomEvent.LeaveRoom]: LeaveRoomRequest;
    [WaitingRoomEvent.VerifyAccessCode]: VerifyAccessCodeRequest;
    [WaitingRoomEvent.WatchRoom]: WatchRoomRequest;
    [WaitingRoomEvent.RemovePlayer]: RemovePlayerRequest;
    [WaitingRoomEvent.GetRoomPlayers]: GetRoomPlayersRequest;
    [WaitingRoomEvent.StartGame]: StartGameRequest;
}

export interface WaitingRoomResultMap {
    [WaitingRoomEvent.RoomCreated]: RoomCreatedResult;
    [WaitingRoomEvent.RoomJoined]: RoomJoinedResult;
    [WaitingRoomEvent.RoomLeft]: RoomLeftResult;
    [WaitingRoomEvent.RoomEnded]: RoomEndedResult;
    [WaitingRoomEvent.VerifyAccessCode]: AccessCodeVerifiedResult;
    [WaitingRoomEvent.RoomStatusUpdated]: RoomStatusResult;
    [WaitingRoomEvent.PlayerRemoved]: PlayerRemovedResult;
    [WaitingRoomEvent.RoomPlayersInfo]: RoomPlayersInfoResult;
    [WaitingRoomEvent.StartGame]: StartGameResult;
}
