export const DATABASE_ERRORS = {
    VALIDATION_ERROR: 'ValidationError',
    CAST_ERROR: 'CastError',
    DUPLICATE_KEY: 11000,
} as const;

export type DatabaseError = keyof typeof DATABASE_ERRORS;
