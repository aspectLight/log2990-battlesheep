/**
 * Enum representing possible errors in lobby operations
 */
export enum LobbyError {
    SocketNotEstablished = 'Socket connection not established',
    RoomNotFound = 'Room not found',
    RoomFull = 'Room is full',
    PlayerAlreadyInRoom = 'Player is already in the room',
    InvalidAccessCode = 'Invalid access code',
    NotAdmin = 'Only admins can perform this action',
    NotEnoughPlayers = 'Not enough players to start the session',
    NotCreator = 'Only creators can perform this action',
    NotParticipant = 'Only participants can perform this action',
    MissingRoomId = 'Room ID is missing',
    UnknownError = 'An unknown error occurred',
}

/**
 * Enum representing errors in lobby operations
 */
export enum LobbyOperationError {
    NotCreator = 'Only creators can perform this action',
    NotParticipant = 'Only participants can perform this action',
    SocketNotEstablished = 'Socket connection not established',
    RoomNotFound = 'Room not found',
    RoomFull = 'Room is full',
    PlayerAlreadyInRoom = 'Player is already in the room',
    InvalidAccessCode = 'Invalid access code',
    NotEnoughPlayers = 'Not enough players to start the session',
    MissingRoomId = 'Room ID is missing',
    UnknownError = 'An unknown error occurred',
}
