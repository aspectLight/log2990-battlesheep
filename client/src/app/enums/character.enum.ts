/**
 * Enum representing possible errors in character creation process
 */
export enum CharacterCreationError {
    InvalidCharacter = 'INVALID_CHARACTER',
    AvatarTaken = 'AVATAR_TAKEN',
    CreationFailed = 'CREATION_FAILED',
    SessionMonitoringFailed = 'SESSION_MONITORING_FAILED',
    AccessCodeNotFound = 'ACCESS_CODE_NOT_FOUND',
    UnexpectedError = 'UNEXPECTED_ERROR',
}
