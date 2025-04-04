export interface ValidationResult {
    isValid: boolean;
    errors: string[];
}

export interface CharacterInputValidationError {
    type: string;
    message: string;
}
