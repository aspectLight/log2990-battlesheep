import { ConnectionState } from '@app/enums/connection-state.enum';

/**
 * Connection status information
 */
export interface ConnectionStatus {
    readonly state: ConnectionState;
    readonly errorMessage?: string;
}
