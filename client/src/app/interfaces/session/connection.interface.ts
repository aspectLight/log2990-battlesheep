import { ConnectionState, WaitingRoomError } from '@app/enums/session.enum';

export interface ConnectionStatus {
    readonly state: ConnectionState;
    readonly errorMessage?: string;
}

export interface ConnectionUIState {
    readonly isConnected: boolean;
    readonly isConnecting: boolean;
}

export interface WaitingRoomPageState {
    isStartingGame: boolean;
    error: WaitingRoomError | null;
    isLeavingRoom: boolean;
}
