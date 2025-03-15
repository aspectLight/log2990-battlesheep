/**
 * Connection states for services
 */
export enum ConnectionState {
    Connecting = 'connecting',
    Connected = 'connected',
    Disconnected = 'disconnected',
}

/**
 * User roles in a game session
 */
export enum UserRole {
    Creator = 'creator',
    Participant = 'participant',
}

/**
 * Connection error messages
 */
export enum ConnectionErrorMessages {
    ConnectionIssue = 'Unable to create room: Connection issue detected',
}

/**
 * Types of room events that a component might need to react to
 */
export enum RoomEventType {
    AdminLeft = 'admin_left',
    PlayerKicked = 'player_kicked',
    PlayerLeft = 'player_left',
    RoomClosed = 'room_closed',
    ConnectionLost = 'connection_lost',
    GameStarted = 'game_started',
    Error = 'error',
}

/**
 * Enum representing the types of notifications that can be displayed
 */
export enum NotificationType {
    Info = 'info',
    Success = 'success',
    Warning = 'warning',
    Error = 'error',
}
