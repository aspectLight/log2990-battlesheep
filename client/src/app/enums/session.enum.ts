export enum WaitingRoomError {
    RoomNotFound = 'RoomNotFound',
    StartGameFailed = 'StartGameFailed',
    ConnectionLost = 'ConnectionLost',
    InvalidState = 'InvalidState',
    PlayerKicked = 'PlayerKicked',
    RoomClosed = 'RoomClosed',
    NotEnoughPlayers = 'NotEnoughPlayers',
    TooManyPlayers = 'TooManyPlayers',
}

export enum ConnectionState {
    Connecting = 'connecting',
    Connected = 'connected',
    Disconnected = 'disconnected',
}

export enum UserRole {
    Creator = 'creator',
    Participant = 'participant',
}

export enum RoomEventType {
    AdminLeft = 'admin_left',
    PlayerKicked = 'player_kicked',
    PlayerLeft = 'player_left',
    RoomClosed = 'room_closed',
    ConnectionLost = 'connection_lost',
    GameStarted = 'game_started',
    Error = 'error',
}

export enum RoomStatusType {
    Locked = 'locked',
    Full = 'full',
}
