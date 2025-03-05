export interface CreateSessionDto {
    adminName: string;
    adminAvatar: string;
}

export interface SessionCreatedDto {
    success: true;
    sessionId: string;
    message?: string;
}

export interface JoinSessionDto {
    playerName: string;
    playerAvatar: string;
}

export interface SessionJoinedDto {
    success: true;
    playerName: string;
    playerAvatar: string;
    message?: string;
}

export interface LeaveSessionDto {
    playerName: string;
    playerAvatar: string;
}

export interface SessionLeftDto {
    success: true;
    playerName: string;
    playerAvatar: string;
    message?: string;
}

export interface ErrorDto {
    success: false;
    message: string;
}

export type WsResponse<T> = T | ErrorDto;
