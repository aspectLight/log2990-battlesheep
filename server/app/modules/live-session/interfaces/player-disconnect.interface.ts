export interface ClientMapping {
    readonly socketId: string;
    readonly playerId: string;
    readonly channelId: string;
}

export interface JoinRoomData {
    readonly channelId: string;
    readonly playerId: string;
}
