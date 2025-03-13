/**
 * Configuration for access code validation
 */
export interface AccessCodeConfig {
    readonly length: number;
    readonly pattern: RegExp;
}
