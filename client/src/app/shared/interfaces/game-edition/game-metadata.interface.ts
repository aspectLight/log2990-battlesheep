export interface GameMetadata {
    name: string;
    description: string;
}

export interface GameMetadataValidation {
    name: {
        valid: boolean;
        errors: string[];
    };
    description: {
        valid: boolean;
        errors: string[];
    };
}
