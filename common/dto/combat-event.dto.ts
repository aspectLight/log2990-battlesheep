export enum CombatSocketEvent {
    Initialize = 'player:combat:initialize',
    Completed = 'player:combat:completed',
    Response = 'combat:response',
}

export interface CombatInitializeRequestDto {
    readonly defenderId: string;
    readonly channelId: string;
}

export interface CombatInitializeResponseDto {
    readonly status: CombatResponseStatus;
    readonly defenderId?: string;
}

export interface CombatCompletedEventDto {
    readonly channelId: string;
    readonly winnerId: string;
    readonly loserId: string;
}

export enum CombatResponseStatus {
    Success = 'SUCCESS',
    ServerError = 'SERVER_ERROR',
    SamePlayerError = 'SAME_PLAYER_ERROR',
    PlayerNotFound = 'PLAYER_NOT_FOUND',
    PlayerAbandoned = 'PLAYER_ABANDONED',
    SessionNotFound = 'SESSION_NOT_FOUND',
}

export type CombatSocketEventMap = {
    [CombatSocketEvent.Initialize]: CombatInitializeRequestDto;
    [CombatSocketEvent.Completed]: CombatCompletedEventDto;
    [CombatSocketEvent.Response]: CombatInitializeResponseDto;
};
