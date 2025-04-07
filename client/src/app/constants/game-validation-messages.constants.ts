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

export const GAME_CREATION_ERRORS = {
    nameAlreadyExists: 'Un jeu avec ce nom existe déjà',
} as const;

export const GAME_EDITOR_FORM_CONTROLS = {
    name: 'name',
    description: 'description',
} as const;

export const GAME_EDITOR_FORM_ERRORS = {
    initError: "Les contrôles du formulaire n'ont pas été correctement initialisés.",
} as const;

export const METADATA_VALIDATION_MESSAGES = {
    namePrefix: 'Nom du jeu : ',
    descriptionPrefix: 'Description du jeu : ',
} as const;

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

export const GAME_METADATA = {
    name: {
        maxLength: GAME_METADATA_LIMITS.name.maxLength,
        minLength: GAME_METADATA_LIMITS.name.minLength,
        validation: {
            minLengthError: `Nom: minimum ${GAME_METADATA_LIMITS.name.minLength} caractères`,
            maxLengthError: `Nom: maximum ${GAME_METADATA_LIMITS.name.maxLength} caractères`,
            invalidCharsError: 'Nom: caractères autorisés (lettres, chiffres, espaces, tirets)',
            whitespaceError: 'Nom: ne peut contenir que des espaces',
        },
        pattern: /^[a-zA-Z0-9\s-]+$/,
    },
    description: {
        maxLength: GAME_METADATA_LIMITS.description.maxLength,
        minLength: GAME_METADATA_LIMITS.description.minLength,
        validation: {
            minLengthError: `Description: minimum ${GAME_METADATA_LIMITS.description.minLength} caractères`,
            maxLengthError: `Description: maximum ${GAME_METADATA_LIMITS.description.maxLength} caractères`,
            whitespaceError: 'Description: ne peut contenir que des espaces',
        },
    },
} as const;
