import { computed, DestroyRef, inject, Injectable, Signal, signal } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { CharacterBuilderService } from '@app/services/character/character-builder.service';
import { GameSessionService, SessionResult } from '@app/services/game/session/game-session.service';
import { UserRole, UserRoleService } from '@app/services/user/user-role.service';
import { JoinGameService } from '@app/services/waiting-room/join-game.service';
import { RoomStatusMonitorService } from '@app/services/waiting-room/room-status-monitor.service';
import { ROUTES } from '@app/shared/constants/routes.constants';
import { catchError, Observable, Subject } from 'rxjs';
import { AvatarWatchService } from './avatar-watch.service';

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

    private readonly characterBuilderService = inject(CharacterBuilderService);
    private readonly gameSessionService = inject(GameSessionService);
    private readonly roomStatusMonitorService = inject(RoomStatusMonitorService);
    private readonly userRoleService = inject(UserRoleService);
    private readonly avatarWatchService = inject(AvatarWatchService);
    private readonly joinGameService = inject(JoinGameService);

    private readonly navigationRequest = new Subject<NavigationRequest>();

    constructor() {
        this.isCharacterLocked = computed(() => this.characterBuilderService.isCharacterLocked());
        this.isCharacterValid = computed(() => this.characterBuilderService.isCharacterValid());
        this.errorMessage = computed(() => this.errorMessageSignal());
        this.isLoading = computed(() => this.isLoadingSignal());
        this.userRole = computed(() => (this.userRoleService.isCreator() ? UserRole.Creator : UserRole.Participant));
        this.isAvatarTaken = computed(() => this.checkIfAvatarIsTaken());
        this.canCreateCharacter = computed(() => this.isCharacterValid() && !this.isAvatarTaken() && !this.isLoading());
    }

    initializeForParticipant(destroyRef: DestroyRef): void {
        if (this.userRoleService.isParticipant()) {
            this.startRoomStatusMonitoring(destroyRef);
        }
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

    createCharacter(destroyRef: DestroyRef): void {
        this.resetError();
        if (!this.canCreateCharacter()) {
            this.handleInvalidCharacterCreation();
            return;
        }

        this.prepareCharacterCreation();
        this.submitCharacterToSession(destroyRef);
    }

    cleanup(): void {
        if (this.userRoleService.isParticipant()) {
            this.roomStatusMonitorService.stopMonitoring();
            this.roomStatusMonitorService.setTransitioningToWaitingRoom(false);
        }
        this.joinGameService.resetJoiningState();
        this.characterBuilderService.resetCharacter();
    }

    private handleInvalidCharacterCreation(): void {
        if (this.isAvatarTaken()) {
            this.handleAvatarTakenError();
        } else if (!this.isCharacterValid()) {
            this.errorMessageSignal.set(CHARACTER_CREATION_MESSAGES[CharacterCreationError.InvalidCharacter]);
        } else {
            this.errorMessageSignal.set(CHARACTER_CREATION_MESSAGES[CharacterCreationError.CreationFailed]);
        }
    }

    private handleSessionResult(result: SessionResult): void {
        this.isLoadingSignal.set(false);
        if (result.success) {
            this.roomStatusMonitorService.setTransitioningToWaitingRoom(true);
            this.navigationRequest.next({ route: ROUTES.waitingRoom });
        } else if (result.error) {
            this.processSessionError(result.error);
        }
    }

    private handleSessionError(error: Error): void {
        this.isLoadingSignal.set(false);
        this.characterBuilderService.unlockCharacter();
        const errorMessage = error.message || TEXT_CONSTANTS.unknownErrorMessage;

        this.navigationRequest.next({
            route: this.getTargetRouteBasedOnRole(),
            error: {
                title: CHARACTER_CREATION_TITLES.errorTitles.unexpectedError,
                message: TEXT_CONSTANTS.errorPrefix + errorMessage,
            },
        });
    }

    private startRoomStatusMonitoring(destroyRef: DestroyRef): void {
        const accessCode = this.gameSessionService.getAccessCode();
        this.roomStatusMonitorService
            .startMonitoring(accessCode, () => this.handleMissingAccessCode())
            .pipe(
                takeUntilDestroyed(destroyRef),
                catchError((error) => {
                    this.handleMonitoringError();
                    throw error;
                }),
            )
            .subscribe();
    }

    private handleMissingAccessCode(): void {
        this.errorMessageSignal.set(CHARACTER_CREATION_MESSAGES[CharacterCreationError.AccessCodeNotFound]);

        this.navigationRequest.next({
            route: this.getTargetRouteBasedOnRole(),
            error: {
                title: CHARACTER_CREATION_TITLES.errorTitles.accessCodeNotFound,
                message: CHARACTER_CREATION_MESSAGES[CharacterCreationError.AccessCodeNotFound],
            },
        });
    }

    private notifyError(navigationRequest: NavigationRequest): void {
        this.isLoadingSignal.set(false);
        this.navigationRequest.next(navigationRequest);
    }

    private checkIfAvatarIsTaken(): boolean {
        const currentAvatar = this.characterBuilderService.avatar();
        return currentAvatar ? this.avatarWatchService.isAvatarTaken(currentAvatar) : false;
    }

    private getTargetRouteBasedOnRole(): string {
        return this.userRoleService.isCreator() ? ROUTES.games : ROUTES.joinSession;
    }

    private resetError(): void {
        this.errorMessageSignal.set(null);
    }

    private prepareCharacterCreation(): void {
        this.isLoadingSignal.set(true);
        this.characterBuilderService.lockCharacter();
        const character = this.characterBuilderService.getCurrentCharacter();
        this.gameSessionService.setCharacterCreation(character);
    }

    private submitCharacterToSession(destroyRef: DestroyRef): void {
        this.gameSessionService
            .handleSessionBasedOnRole()
            .pipe(takeUntilDestroyed(destroyRef))
            .subscribe({
                next: (result: SessionResult) => this.handleSessionResult(result),
                error: (error) => this.handleSessionError(error),
            });
    }

    private processSessionError(errorMessage: string): void {
        if (errorMessage.includes(TEXT_CONSTANTS.avatarTakenKeyword)) {
            this.characterBuilderService.unlockCharacter();
            this.errorMessageSignal.set(CHARACTER_CREATION_MESSAGES[CharacterCreationError.AvatarTaken]);
        } else {
            this.notifyError({
                route: this.getTargetRouteBasedOnRole(),
                error: {
                    title: CHARACTER_CREATION_TITLES.errorTitles.sessionError,
                    message: errorMessage,
                },
            });
        }
    }

    private handleAvatarTakenError(): void {
        const currentAvatar = this.characterBuilderService.avatar();
        if (currentAvatar) {
            const playerName = this.avatarWatchService.getPlayerNameUsingAvatar(currentAvatar) ?? TEXT_CONSTANTS.defaultPlayerName;
            this.errorMessageSignal.set(TEXT_CONSTANTS.avatarTakenSpecificMessage(playerName));
        } else {
            this.errorMessageSignal.set(CHARACTER_CREATION_MESSAGES[CharacterCreationError.AvatarTaken]);
        }
    }

    private handleMonitoringError(): void {
        this.notifyError({
            route: this.getTargetRouteBasedOnRole(),
            error: {
                title: CHARACTER_CREATION_TITLES.errorTitles.monitoringError,
                message: CHARACTER_CREATION_MESSAGES[CharacterCreationError.SessionMonitoringFailed],
            },
        });
    }
}
