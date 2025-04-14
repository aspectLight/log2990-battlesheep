import { RoomEventType, WaitingRoomError } from '@app/enums/session.enum';

export interface AccessCodeConfig {
    readonly length: number;
    readonly pattern: RegExp;
}

export interface RoomEvent<T = void> {
    type: RoomEventType;
    data?: T;
}

export interface RoomLockState {
    isRoomLocked: boolean;
    isToggling: boolean;
    playerCount: number;
    maxPlayers: number;
    manuallyLocked: boolean;
}

export interface WaitingRoomPageState {
    isStartingGame: boolean;
    error: WaitingRoomError | null;
    isLeavingRoom: boolean;
}

export interface BaseJoinResponse {
    isJoined: boolean;
    reason?: string;
}

export interface JoinRoomResponse extends BaseJoinResponse {
    hostId?: string;
}
