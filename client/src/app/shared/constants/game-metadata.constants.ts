export const gameMetadata = {
    name: {
        maxLength: 50,
        minLength: 3,
        validation: {
            minLengthError: (min: number) => `Name must be at least ${min} characters`,
            maxLengthError: (max: number) => `Name cannot exceed ${max} characters`,
            invalidCharsError: 'Name can only contain letters, numbers, spaces and hyphens',
        },
        pattern: /^[a-zA-Z0-9\s-]+$/,
    },
    description: {
        maxLength: 300,
        minLength: 10,
        validation: {
            minLengthError: (min: number) => `Description must be at least ${min} characters`,
            maxLengthError: (max: number) => `Description cannot exceed ${max} characters`,
        },
    },
} as const;
