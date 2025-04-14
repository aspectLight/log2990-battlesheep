import { NotificationType } from '@app/enums/notification.enum';
import { ValidationErrorType } from '@app/enums/validation.enum';
import { NotificationMessage } from '@app/interfaces/ui/notification.interface';
import { Attribute } from '@common/enums/attribute.enum';
import { CHARACTER_NAME_CONSTRAINTS } from './character-config.constants';

export const AVATAR_SELECTION_UI = {
    tooltipPrefix: 'Cliquer pour sélectionner ',
    pointerCursor: 'pointer',
    defaultCursor: 'default',
};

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
};

export const CHARACTER_NAME_ERRORS: Record<ValidationErrorType, string> = {
    [ValidationErrorType.Required]: 'Le nom est requis',
    [ValidationErrorType.MinLength]: `Le nom doit comporter au moins ${CHARACTER_NAME_CONSTRAINTS.minLength} caractères`,
    [ValidationErrorType.MaxLength]: `Le nom ne peut pas dépasser ${CHARACTER_NAME_CONSTRAINTS.maxLength} caractères`,
    [ValidationErrorType.Pattern]: 'Le nom ne peut contenir que des lettres, des chiffres et des tirets',
    [ValidationErrorType.ContainsSpace]: "Le nom ne peut pas contenir d'espaces",
};

export const ATTRIBUTE_CLASSES: Record<Attribute, string> = {
    [Attribute.Health]: 'health',
    [Attribute.Speed]: 'speed',
    [Attribute.Attack]: 'attack',
    [Attribute.Defense]: 'defense',
};
