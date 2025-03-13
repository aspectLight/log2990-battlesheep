import { AccessCodeConfig } from '@app/interfaces/access-code-config.interface';

/**
 * Configuration for access code validation rules
 */
export const ACCESS_CODE_CONFIG: AccessCodeConfig = {
    length: 4,
    pattern: /^\d{4}$/,
} as const;
