export interface DebugModeToggleRequestDto {
    readonly channelId: string;
    readonly enabled: boolean;
}

export interface DebugModeToggleResponseDto {
    readonly success: boolean;
    readonly debugModeEnabled?: boolean;
}

export interface DebugModeChangedEventDto {
    readonly channelId: string;
    readonly debugModeEnabled: boolean;
}

export enum DebugModeEventType {
    ToggleDebugMode = 'TOGGLE_DEBUG_MODE',
    DebugModeChanged = 'DEBUG_MODE_CHANGED',
}

export interface DebugModeEventMap {
    [DebugModeEventType.ToggleDebugMode]: DebugModeToggleRequestDto | DebugModeToggleResponseDto;
    [DebugModeEventType.DebugModeChanged]: DebugModeChangedEventDto;
}
