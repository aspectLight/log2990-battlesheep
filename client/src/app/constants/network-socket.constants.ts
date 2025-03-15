/**
 * Socket connection configuration
 */
export const SOCKET_CONFIG = {
    url: 'http://localhost:3000',
    options: {
        transports: ['websocket'] as string[],
        upgrade: false,
    },
} as const;

/**
 * Socket event names for communication
 */
export const SOCKET_EVENTS = {
    connect: 'connect',
    disconnect: 'disconnect',
    joinRoom: 'joinRoom',
} as const;

/**
 * Socket connection timeout values in milliseconds
 */
export const SOCKET_CONNECTION_TIMEOUTS = {
    connectionAttempt: 200,
} as const;

/**
 * Validation timing values in milliseconds
 */
export const VALIDATION_TIMING = {
    debounceTimeMs: 100,
} as const;
