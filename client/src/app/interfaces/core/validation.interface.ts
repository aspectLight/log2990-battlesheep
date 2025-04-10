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

export interface ValidationItem {
    name: string;
    isValid: boolean;
    message: string;
    icon: string;
}

export interface BoardValidationItemConfig {
    name: string;
    icon: string;
    getMessage: () => string;
}

export interface MetadataValidationItemConfig {
    name: string;
    icon: string;
    getMessage: (errors: string[]) => string;
}
