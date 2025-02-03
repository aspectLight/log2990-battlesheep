export enum DatabaseError {
    // Erreurs Mongoose
    VALIDATION_ERROR = 'ValidationError',
    CAST_ERROR = 'CastError',

    // Erreurs MongoDB
    DUPLICATE_KEY = 11000,
}
