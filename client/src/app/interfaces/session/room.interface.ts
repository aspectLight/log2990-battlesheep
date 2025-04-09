import { RoomEventType } from '@app/enums/session.enum';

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
