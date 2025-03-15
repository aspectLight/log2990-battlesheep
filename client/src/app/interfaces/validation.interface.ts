/**
 * Interface for validation result
 */
export interface ValidationResult {
    isValid: boolean;
    errors: string[];
}

/**
 * Interface for validation errors
 */
export interface CharacterInputValidationError {
    type: string;
    message: string;
}

/**
 * Interface for validation config
 */
export interface ValidationConfig {
    gameMetadataLimits: GameMetadataLimits;
    gameMetadata: GameMetadataConfig;
    validationMessages: ValidationMessages;
    metadataValidationMessages: MetadataValidationMessages;
    gameEditorFormControls: GameEditorFormControls;
    gameEditorFormErrors: GameEditorFormErrors;
}

/**
 * Interface for game metadata limits
 */
export interface GameMetadataLimits {
    readonly name: {
        readonly maxLength: number;
        readonly minLength: number;
    };
    readonly description: {
        readonly maxLength: number;
        readonly minLength: number;
    };
}

/**
 * Interface for game metadata validation configuration
 */
export interface GameMetadataConfig {
    readonly name: {
        readonly maxLength: number;
        readonly minLength: number;
        readonly validation: {
            readonly minLengthError: string;
            readonly maxLengthError: string;
            readonly invalidCharsError: string;
            readonly whitespaceError: string;
        };
        readonly pattern: RegExp;
    };
    readonly description: {
        readonly maxLength: number;
        readonly minLength: number;
        readonly validation: {
            readonly minLengthError: string;
            readonly maxLengthError: string;
            readonly whitespaceError: string;
        };
    };
}

/**
 * Interface for validation messages
 */
export interface ValidationMessages {
    readonly boardNotInitialized: string;
    readonly flagRequirement: string;
    readonly spawnPointRequirements: string;
    readonly minimumItemsRequirements: string;
    readonly doorRequirements: string;
    readonly surfaceRequirements: string;
    readonly accessibility: string;
    readonly invalidMetadata: string;
}

/**
 * Interface for metadata validation message prefixes
 */
export interface MetadataValidationMessages {
    readonly namePrefix: string;
    readonly descriptionPrefix: string;
}

/**
 * Interface for game editor form control names
 */
export interface GameEditorFormControls {
    readonly name: string;
    readonly description: string;
}

/**
 * Interface for game editor form error messages
 */
export interface GameEditorFormErrors {
    readonly initError: string;
}
