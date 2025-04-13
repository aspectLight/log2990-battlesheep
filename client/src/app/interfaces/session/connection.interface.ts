import { ConnectionState } from '@app/enums/session.enum';

export interface BaseConnectionState {
    readonly state?: ConnectionState;
    readonly errorMessage?: string;
}

export interface ConnectionStatus extends BaseConnectionState {
    readonly state: ConnectionState;
}

export interface ConnectionUIState {
    readonly isConnected: boolean;
    readonly isConnecting: boolean;
}
