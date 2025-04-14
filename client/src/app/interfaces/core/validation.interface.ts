export interface BaseValidationResult {
    isValid: boolean;
    errors: string[];
}

export interface ValidationResult extends BaseValidationResult {}

export interface BaseValidationError {
    type: string;
    message: string;
}

export interface CharacterInputValidationError extends BaseValidationError {}

export interface BaseFieldValidation {
    valid: boolean;
    errors: string[];
}

export interface FieldValidation extends BaseFieldValidation {}

export interface BaseValidationItem {
    name: string;
    isValid: boolean;
    message: string;
}

export interface ValidationItem extends BaseValidationItem {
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
