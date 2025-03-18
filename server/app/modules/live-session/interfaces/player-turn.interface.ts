/**
 * @interface ValidationResult
 * @description Result of validating an end turn request
 */
export interface ValidationResult {
    readonly isValid: boolean;
    readonly message?: string;
}
