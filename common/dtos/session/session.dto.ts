export interface Player {
    id: number;
    name: string;
    avatar: string;
}

export interface CreateSessionDto {
    adminName: string;
    adminAvatar: string;
}

export interface SessionCreatedDto {
    sessionId: string;
    sessionPlayers: Player[];
}

export interface JoinSessionDto {
    sessionId: string;
    playerName: string;
    playerAvatar: string;
}

export interface PlayerData {
    name: string;
    avatar: string;
}

export interface SessionJoinedDto {
    success: true;
    playersData: PlayerData[];
    message?: string;
}

export interface LeaveSessionDto {
    playerName: string;
    playerAvatar: string;
}

export interface SessionLeftDto {
    success: true;
    playersData: PlayerData[];
    message?: string;
}

export interface ErrorDto {
    success: false;
    message: string;
}

export type WsResponse<T> = T | ErrorDto;
