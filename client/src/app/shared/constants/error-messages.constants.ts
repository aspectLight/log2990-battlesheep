export const ACCESS_CODE_VALIDATION_ERRORS = {
    required: 'Access code is required',
    pattern: 'Access code must contain only 6 digits',
    maxLength: 'Access code must be 6 digits',
} as const;

export const JOIN_SESSION_ERRORS = {
    unexpected: 'An unexpected error occurred. Please try again',
    defaultFailure: 'Failed to join session. Please try again',
} as const;
