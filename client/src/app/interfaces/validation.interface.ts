export interface BaseValidationResult {
    isValid: boolean;
    errors: string[];
}

export interface ValidationResult extends BaseValidationResult {}

export interface CharacterInputValidationError {
    type: string;
    message: string;
}

export interface FieldValidation {
    valid: boolean;
    errors: string[];
}
