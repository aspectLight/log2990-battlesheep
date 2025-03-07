import { Attribute } from '@common/enums/attribute.enum';

export enum WaitingRoomEvent {
    CreateRoom = 'waiting-room:create',
    JoinRoom = 'waiting-room:join',
    LeaveRoom = 'waiting-room:leave',
    RoomCreated = 'waiting-room:created',
    RoomJoined = 'waiting-room:joined',
    RoomLeft = 'waiting-room:left',
    RoomEnded = 'waiting-room:ended',
    VerifyAccessCode = 'waiting-room:verify-access',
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
}

export interface WaitingRoomPlayerDto {
    readonly id: string;
    readonly name: string;
    readonly avatar: string;
    readonly attributeModifier: Attribute;
    readonly attributes: Record<Attribute, number>;
}

export interface CreateRoomRequest {
    readonly hostName: string;
    readonly hostAvatar: string;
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
    readonly playerAvatar: string;
    readonly attributeModifier: Attribute;
    readonly attributes: Record<Attribute, number>;
}

export enum JoinRoomFailureReason {
    RoomNotFound = 'ROOM_NOT_FOUND',
    RoomFull = 'ROOM_FULL',
}

export interface RoomJoinedResult {
    readonly isJoined: boolean;
    readonly players?: WaitingRoomPlayerDto[];
    readonly reason?: JoinRoomFailureReason;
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
}

export interface RoomEndedResult {
    readonly reason: RoomEndReason;
}

export interface VerifyAccessCodeRequest {
    readonly accessCode: string;
}

export interface AccessCodeVerifiedResult {
    readonly isValid: boolean;
}

export interface WaitingRoomRequestMap {
    [WaitingRoomEvent.CreateRoom]: CreateRoomRequest;
    [WaitingRoomEvent.JoinRoom]: JoinRoomRequest;
    [WaitingRoomEvent.LeaveRoom]: LeaveRoomRequest;
    [WaitingRoomEvent.VerifyAccessCode]: VerifyAccessCodeRequest;
}

export interface WaitingRoomResultMap {
    [WaitingRoomEvent.RoomCreated]: RoomCreatedResult;
    [WaitingRoomEvent.RoomJoined]: RoomJoinedResult;
    [WaitingRoomEvent.RoomLeft]: RoomLeftResult;
    [WaitingRoomEvent.RoomEnded]: RoomEndedResult;
    [WaitingRoomEvent.VerifyAccessCode]: AccessCodeVerifiedResult;
}
