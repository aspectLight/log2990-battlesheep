export enum SessionEvents {
    CreateSession = 'createSession',
    JoinSession = 'joinSession',
    LeaveSession = 'leaveSession',

    SessionCreated = 'sessionCreated',
    SessionJoined = 'sessionJoined',
    SessionLeft = 'sessionLeft',
    SessionEnded = 'sessionEnded',

    Validate = 'validate',
    ValidateACK = 'validateWithAck',
    BroadcastAll = 'broadcastAll',
    JoinRoom = 'joinRoom',
    RoomMessage = 'roomMessage',

    WordValidated = 'wordValidated',
    MassMessage = 'massMessage',
    Hello = 'hello',
    Clock = 'clock',
}
