import { computed, inject, Injectable, Signal, signal } from '@angular/core';

import { ROUTES } from '@app/constants/routes.constants';
import { Observable, Subject } from 'rxjs';
import { CharacterBuilderService } from './character-builder.service';
import { UserRole, UserRoleService } from './user-role.service';

export enum CharacterCreationError {
    InvalidCharacter = 'INVALID_CHARACTER',
    AvatarTaken = 'AVATAR_TAKEN',
    CreationFailed = 'CREATION_FAILED',
    SessionMonitoringFailed = 'SESSION_MONITORING_FAILED',
    AccessCodeNotFound = 'ACCESS_CODE_NOT_FOUND',
    UnexpectedError = 'UNEXPECTED_ERROR',
}

export interface ErrorMessagesConfig {
    [CharacterCreationError.InvalidCharacter]: string;
    [CharacterCreationError.AvatarTaken]: string;
    [CharacterCreationError.CreationFailed]: string;
    [CharacterCreationError.SessionMonitoringFailed]: string;
    [CharacterCreationError.AccessCodeNotFound]: string;
    [CharacterCreationError.UnexpectedError]: string;
}

export interface CharacterCreationConfig {
    readonly creator: string;
    readonly participant: string;
    readonly loadingText: string;
    readonly returnButtonText: {
        readonly creator: string;
        readonly participant: string;
    };
    readonly errorTitles: {
        readonly accessCodeNotFound: string;
        readonly sessionError: string;
        readonly monitoringError: string;
        readonly unexpectedError: string;
    };
}

export const TEXT_CONSTANTS = {
    defaultPlayerName: 'un autre joueur',
    formatPlaceholder: '%s',
    avatarTakenSpecificMessage: (playerName: string) => `Cet avatar est déjà utilisé par ${playerName}. Veuillez en choisir un autre.`,
    unknownErrorMessage: 'Erreur inconnue',
    errorPrefix: "Une erreur s'est produite: ",
    avatarTakenKeyword: 'avatar',
} as const;

export const CHARACTER_CREATION_MESSAGES: ErrorMessagesConfig = {
    [CharacterCreationError.InvalidCharacter]: "Veuillez fournir un nom valide et sélectionner un modificateur d'attribut",
    [CharacterCreationError.AvatarTaken]: 'Cet avatar est déjà utilisé par un autre joueur',
    [CharacterCreationError.CreationFailed]: 'Impossible de créer le personnage en ce moment. Veuillez réessayer.',
    [CharacterCreationError.SessionMonitoringFailed]: 'Erreur lors de la surveillance de la session',
    [CharacterCreationError.AccessCodeNotFound]: "Erreur: Code d'accès non trouvé. Veuillez retourner à l'écran précédent.",
    [CharacterCreationError.UnexpectedError]: "Une erreur s'est produite",
};

export const CHARACTER_CREATION_TITLES: CharacterCreationConfig = {
    creator: 'Créer la session',
    participant: 'Rejoindre la session',
    loadingText: 'Chargement...',
    returnButtonText: {
        creator: 'Retourner à la liste des jeux',
        participant: 'Retourner à la page de connexion',
    },
    errorTitles: {
        accessCodeNotFound: "Code d'accès non trouvé",
        sessionError: 'Erreur de session',
        monitoringError: 'Erreur de surveillance',
        unexpectedError: 'Erreur inattendue',
    },
} as const;

export interface NavigationRequest {
    route: string;
    error?: {
        title: string;
        message: string;
    };
}

@Injectable({
    providedIn: 'root',
})
export class CharacterCreationService {
    readonly isCharacterLocked: Signal<boolean>;
    readonly isCharacterValid: Signal<boolean>;
    readonly errorMessage: Signal<string | null>;
    readonly isLoading: Signal<boolean>;
    readonly userRole: Signal<UserRole>;
    readonly isAvatarTaken: Signal<boolean>;
    readonly canCreateCharacter: Signal<boolean>;

    private readonly errorMessageSignal = signal<string | null>(null);
    private readonly isLoadingSignal = signal<boolean>(false);
    private readonly isAvatarTakenSignal = signal<boolean>(false);

    private readonly characterBuilderService = inject(CharacterBuilderService);
    private readonly userRoleService = inject(UserRoleService);

    private readonly navigationRequest = new Subject<NavigationRequest>();

    constructor() {
        this.isCharacterLocked = computed(() => this.characterBuilderService.isCharacterLocked());
        this.isCharacterValid = computed(() => this.characterBuilderService.isCharacterValid());
        this.errorMessage = computed(() => this.errorMessageSignal());
        this.isLoading = computed(() => this.isLoadingSignal());
        this.userRole = computed(() => (this.userRoleService.isCreator() ? UserRole.Creator : UserRole.Participant));
        this.isAvatarTaken = computed(() => this.isAvatarTakenSignal());
        this.canCreateCharacter = computed(() => this.isCharacterValid() && !this.isAvatarTaken() && !this.isLoading());
    }

    getButtonTitle(): string {
        if (!this.isCharacterValid()) {
            return CHARACTER_CREATION_MESSAGES[CharacterCreationError.InvalidCharacter];
        }
        if (this.isAvatarTaken()) {
            return CHARACTER_CREATION_MESSAGES[CharacterCreationError.AvatarTaken];
        }
        return this.userRoleService.isCreator() ? CHARACTER_CREATION_TITLES.creator : CHARACTER_CREATION_TITLES.participant;
    }

    getNavigationRequests(): Observable<NavigationRequest> {
        return this.navigationRequest.asObservable();
    }

    getReturnRoute(): string {
        return this.getTargetRouteBasedOnRole();
    }

    getWaitingRoomRoute(): string {
        return ROUTES.waitingRoom;
    }

    cleanup(): void {
        this.characterBuilderService.resetCharacter();
    }

    private getTargetRouteBasedOnRole(): string {
        return this.userRoleService.isCreator() ? ROUTES.games : ROUTES.joinSession;
    }
}
