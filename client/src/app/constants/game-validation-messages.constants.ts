/**
 * Game validation messages for board validation
 */
export const VALIDATION_MESSAGES = {
    boardNotInitialized: "Le plateau n'est pas initialisé",
    flagRequirement: 'Le mode Capture The Flag nécessite exactement un drapeau',
    spawnPointRequirements: 'Nombre incorrect de points de réapparition pour la taille de carte sélectionnée',
    minimumItemsRequirements: "Pas assez d'objets placés sur le plateau",
    doorRequirements: 'Certaines portes ne sont pas correctement connectées aux murs',
    surfaceRequirements: 'Plus de 50% du plateau doit être une surface accessible',
    accessibility: 'Toutes les tuiles accessibles doivent être connectées',
    invalidMetadata: 'Veuillez compléter correctement le formulaire de métadonnées du jeu',
} as const;

/**
 * Form control names
 */
export const GAME_EDITOR_FORM_CONTROLS = {
    name: 'name',
    description: 'description',
} as const;

/**
 * Form error messages
 */
export const GAME_EDITOR_FORM_ERRORS = {
    initError: "Les contrôles du formulaire n'ont pas été correctement initialisés.",
} as const;

/**
 * Metadata validation messages prefixes
 */
export const METADATA_VALIDATION_MESSAGES = {
    namePrefix: 'Nom du jeu : ',
    descriptionPrefix: 'Description du jeu : ',
} as const;

/**
 * Game metadata length limits
 */
export const GAME_METADATA_LIMITS = {
    name: {
        maxLength: 10,
        minLength: 3,
    },
    description: {
        maxLength: 15,
        minLength: 6,
    },
} as const;

/**
 * Game metadata validation configuration
 */
export const GAME_METADATA = {
    name: {
        maxLength: GAME_METADATA_LIMITS.name.maxLength,
        minLength: GAME_METADATA_LIMITS.name.minLength,
        validation: {
            minLengthError: `Le nom doit comporter au moins ${GAME_METADATA_LIMITS.name.minLength} caractères`,
            maxLengthError: `Le nom ne peut pas dépasser ${GAME_METADATA_LIMITS.name.maxLength} caractères`,
            invalidCharsError: 'Le nom ne peut contenir que des lettres, des chiffres, des espaces et des tirets',
            whitespaceError: "Le nom ne peut pas être constitué uniquement d'espaces",
        },
        pattern: /^[a-zA-Z0-9\s-]+$/,
    },
    description: {
        maxLength: GAME_METADATA_LIMITS.description.maxLength,
        minLength: GAME_METADATA_LIMITS.description.minLength,
        validation: {
            minLengthError: `La description doit comporter au moins ${GAME_METADATA_LIMITS.description.minLength} caractères`,
            maxLengthError: `La description ne peut pas dépasser ${GAME_METADATA_LIMITS.description.maxLength} caractères`,
            whitespaceError: "La description ne peut pas être constituée uniquement d'espaces",
        },
    },
} as const;
