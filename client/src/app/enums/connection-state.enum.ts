/**
 * Connection states for socket communication
 */
export enum ConnectionState {
    /** Socket connection is being established */
    Connecting = 'connecting',
    /** Socket is successfully connected */
    Connected = 'connected',
    /** Socket failed to connect or disconnected */
    Disconnected = 'disconnected',
}
