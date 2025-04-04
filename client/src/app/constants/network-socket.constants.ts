import { environment } from 'src/environments/environment';

export const SOCKET_CONFIG = {
    url: environment.socketUrl,
    options: {
        transports: ['websocket'] as string[],
        upgrade: false,
    },
} as const;

export const SOCKET_EVENTS = {
    connect: 'connect',
    disconnect: 'disconnect',
    joinRoom: 'joinRoom',
} as const;

export const SOCKET_CONNECTION_TIMEOUTS = {
    connectionAttempt: 400,
} as const;

export const VALIDATION_TIMING = {
    debounceTimeMs: 200,
} as const;
