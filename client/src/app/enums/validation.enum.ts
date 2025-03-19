/**
 * Error types returned by form validation
 */
export enum AccessCodeValidationErrorType {
    MaxLength = 'maxlength',
    Pattern = 'pattern',
    Required = 'required',
}

/**
 * Validation error messages
 */
export enum ValidationErrorMessages {
    MaxLength = "Le code d'accès doit comporter 4 chiffres",
    Pattern = "Le code d'accès doit contenir uniquement des chiffres",
    Required = "Le code d'accès est requis",
}

/**
 * Types of validation errors
 */
export enum ValidationErrorType {
    Required = 'required',
    MinLength = 'minlength',
    MaxLength = 'maxlength',
    Pattern = 'pattern',
    ContainsSpace = 'containsSpace',
}

/**
 * Form control identifiers
 */
export enum JoinFormControl {
    AccessCode = 'accessCode',
    UpdateOn = 'change',
}
