/**
 * Loading state tracking
 */
export interface LoadingState {
    readonly isLoading: boolean;
}

/**
 * UI state for connection status
 */
export interface ConnectionUIState {
    readonly isConnected: boolean;
    readonly isConnecting: boolean;
}
