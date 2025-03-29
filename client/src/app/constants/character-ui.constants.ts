import { CharacterCreationError } from '@app/enums/character.enum';
import { NotificationType } from '@app/enums/connection.enum';
import { ValidationErrorType } from '@app/enums/validation.enum';
import { NotificationMessage } from '@app/interfaces/session.interface';
import { CHARACTER_NAME_CONSTRAINTS } from './character-config.constants';

/**
 * Character creation UI elements configuration
 */
export const CHARACTER_SCREEN_LABELS = {
    pageTitle: 'Création de Personnage',
    noPlayersMessage: 'En attente de joueurs...',
    attributeModifierLabel: 'Modificateur :',
} as const;

/**
 * General text constants for character creation
 */
export const AVATAR_SELECTION_FEEDBACK = {
    avatarTakenSpecificMessage: (playerName: string) => `Cet avatar est déjà utilisé par ${playerName}. Veuillez en choisir un autre.`,
} as const;

/**
 * Character creation error messages by error type
 */
export const CHARACTER_CREATION_ERRORS = {
    [CharacterCreationError.InvalidCharacter]: "Veuillez fournir un nom valide et sélectionner un modificateur d'attribut",
    [CharacterCreationError.AvatarTaken]: 'Cet avatar est déjà utilisé par un autre joueur',
    [CharacterCreationError.CreationFailed]: 'Impossible de créer le personnage en ce moment. Veuillez réessayer.',
    [CharacterCreationError.SessionMonitoringFailed]: 'Erreur lors de la surveillance de la session',
    [CharacterCreationError.AccessCodeNotFound]: "Erreur: Code d'accès non trouvé. Veuillez retourner à l'écran précédent.",
    [CharacterCreationError.UnexpectedError]: "Une erreur s'est produite",
} as const;

/**
 * Notification configurations for character creation
 */
export const CHARACTER_SESSION_NOTIFICATIONS = {
    errors: {
        unknown: 'Une erreur inconnue est survenue',
        sessionTitle: 'Erreur de création de session',
    },
    sessionError: (errorMessage: string): NotificationMessage => ({
        type: NotificationType.Error,
        title: CHARACTER_SESSION_NOTIFICATIONS.errors.sessionTitle,
        message: errorMessage || CHARACTER_SESSION_NOTIFICATIONS.errors.unknown,
        dismissable: true,
    }),
    gameAlreadyStarted: {
        title: 'Partie déjà démarrée',
        message: "La partie a déjà été lancée par l'administrateur. Vous ne pouvez plus y accéder.",
    },
} as const;

/**
 * Validation error messages for character name
 */
export const CHARACTER_NAME_ERRORS: Record<ValidationErrorType, string> = {
    [ValidationErrorType.Required]: 'Name is required',
    [ValidationErrorType.MinLength]: `Le nom doit comporter au moins ${CHARACTER_NAME_CONSTRAINTS.minLength} caractères`,
    [ValidationErrorType.MaxLength]: `Le nom ne peut pas dépasser ${CHARACTER_NAME_CONSTRAINTS.maxLength} caractères`,
    [ValidationErrorType.Pattern]: 'Le nom ne peut contenir que des lettres, des chiffres et des tirets',
    [ValidationErrorType.ContainsSpace]: "Le nom ne peut pas contenir d'espaces",
} as const;
