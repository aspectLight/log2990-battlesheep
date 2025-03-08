import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit, computed, inject, signal } from '@angular/core';
import { Router } from '@angular/router';
import { AttributeToggleButtonsComponent } from '@app/components/attribute-toggle-buttons/attribute-toggle-buttons.component';
import { AvatarSelectionComponent } from '@app/components/avatar-selection/avatar-selection.component';
import { CharacterMetadataInputComponent } from '@app/components/character-metadata-input/character-metadata-input.component';
import { NotificationModalComponent } from '@app/components/notification-modal/notification-modal.component';
import { AvatarWatchService } from '@app/services/character/avatar-watch.service';
import { CharacterBuilderService } from '@app/services/character/character-builder.service';
import { GameSessionService, SessionResult } from '@app/services/game/session/game-session.service';
import { NotificationNavigationService } from '@app/services/notification/notification.service';
import { UserRole, UserRoleService } from '@app/services/user/user-role.service';
import { RoomStatusMonitorService } from '@app/services/waiting-room/room-status-monitor.service';
import { ROUTES } from '@app/shared/constants/routes.constants';
import { Subject, takeUntil } from 'rxjs';

// Constants
const AVATAR_TRACKING_CHECK_DELAY_MS = 2000;

@Component({
    selector: 'app-character-creation-page',
    imports: [CommonModule, AvatarSelectionComponent, CharacterMetadataInputComponent, AttributeToggleButtonsComponent, NotificationModalComponent],
    templateUrl: './character-creation-page.component.html',
    styleUrl: './character-creation-page.component.scss',
})
export class CharacterCreationPageComponent implements OnInit, OnDestroy {
    // Public readonly computed signals for template binding
    readonly isCharacterLocked = this.characterBuilderService.isCharacterLocked;
    readonly isCharacterValid = this.characterBuilderService.isCharacterValid;
    readonly errorMessage = computed(() => this.errorMessageSignal());
    readonly isLoading = computed(() => this.isLoadingSignal());
    readonly userRole = computed(() => (this.userRoleService.isCreator() ? UserRole.Creator : UserRole.Participant));

    // Check if the current avatar is already selected by another player
    readonly isAvatarTaken = computed(() => {
        const currentAvatar = this.characterBuilderService.avatar();
        return currentAvatar ? this.avatarWatchService.isAvatarTaken(currentAvatar) : false;
    });

    // Combine all validations to determine if the character can be created
    readonly canCreateCharacter = computed(() => this.isCharacterValid() && !this.isAvatarTaken() && !this.isLoading());

    // Title text for button (to avoid string interpolation issues with French text)
    readonly invalidCharacterTitle = "Veuillez fournir un nom valide et sélectionner un modificateur d'attribut";
    readonly avatarTakenTitle = 'Cet avatar est déjà utilisé par un autre joueur';
    readonly validCreatorCharacterTitle = 'Créer la session';
    readonly validParticipantCharacterTitle = 'Rejoindre la session';

    // Private mutable signals
    private readonly errorMessageSignal = signal<string | null>(null);
    private readonly isLoadingSignal = signal<boolean>(false);
    private readonly destroy$ = new Subject<void>();

    // Service injections
    private readonly notificationNavigationService = inject(NotificationNavigationService);
    private readonly roomStatusMonitorService = inject(RoomStatusMonitorService);
    private readonly userRoleService = inject(UserRoleService);
    private readonly avatarWatchService = inject(AvatarWatchService);

    constructor(
        private readonly characterBuilderService: CharacterBuilderService,
        private readonly gameSessionService: GameSessionService,
        private readonly router: Router,
    ) {}

    ngOnInit(): void {
        // Only start room status monitoring if the user is a participant (not a creator)
        if (this.userRoleService.isParticipant()) {
            // Start monitoring the room's status
            this.startRoomStatusMonitoring();

            // Log a warning if the avatar tracking isn't working
            setTimeout(() => {
                if (this.avatarWatchService.takenAvatars().length === 0) {
                    // eslint-disable-next-line no-console
                    console.warn('[CharacterCreationPage] No taken avatars detected. Avatar tracking may not be working properly.');
                } else {
                    // eslint-disable-next-line no-console
                    console.log('[CharacterCreationPage] Avatar tracking is working. Taken avatars:', this.avatarWatchService.takenAvatars());
                }
            }, AVATAR_TRACKING_CHECK_DELAY_MS);
        }
    }

    getButtonTitle(): string {
        if (!this.isCharacterValid()) {
            return this.invalidCharacterTitle;
        }

        if (this.isAvatarTaken()) {
            return this.avatarTakenTitle;
        }

        // Return different button text based on user role
        return this.userRoleService.isCreator() ? this.validCreatorCharacterTitle : this.validParticipantCharacterTitle;
    }

    onReturn(): void {
        // Handle return navigation differently based on role
        const targetRoute = this.userRoleService.isCreator() ? ROUTES.games : ROUTES.joinSession;
        this.router.navigate([targetRoute]);
    }

    createCharacter(): void {
        // Clear any previous error messages
        this.errorMessageSignal.set(null);

        // Safety check: Ensure we're not creating a character when a condition prevents it
        if (!this.canCreateCharacter()) {
            // If the avatar is already taken, show that specific error
            if (this.isAvatarTaken()) {
                const currentAvatar = this.characterBuilderService.avatar();
                if (currentAvatar) {
                    const playerName = this.avatarWatchService.getPlayerNameUsingAvatar(currentAvatar);
                    const ownerName = playerName || 'un autre joueur';
                    this.errorMessageSignal.set(`Cet avatar est déjà utilisé par ${ownerName}. Veuillez en choisir un autre.`);
                } else {
                    this.errorMessageSignal.set('Cet avatar est déjà utilisé par un autre joueur. Veuillez en choisir un autre.');
                }
            } else if (!this.isCharacterValid()) {
                this.errorMessageSignal.set(this.invalidCharacterTitle);
            } else {
                this.errorMessageSignal.set('Impossible de créer le personnage en ce moment. Veuillez réessayer.');
            }
            return;
        }

        // Set loading state
        this.isLoadingSignal.set(true);

        // Lock the character to prevent further changes
        this.characterBuilderService.lockCharacter();
        const character = this.characterBuilderService.getCurrentCharacter();
        this.gameSessionService.setCharacterCreation(character);

        // Attempt to create/join the session
        this.gameSessionService
            .handleSessionBasedOnRole()
            .pipe(takeUntil(this.destroy$))
            .subscribe({
                next: (result: SessionResult) => {
                    this.isLoadingSignal.set(false);

                    if (result.success) {
                        this.router.navigate([ROUTES.waitingRoom]);
                    } else if (result.error) {
                        // Check if error is related to avatar availability
                        if (result.error.includes('avatar')) {
                            this.characterBuilderService.unlockCharacter();
                            this.errorMessageSignal.set('Cet avatar est déjà utilisé par un autre joueur. Veuillez en choisir un autre.');
                        } else {
                            // Show notification modal with error and navigate when dismissed
                            this.showErrorAndNavigate('Erreur de session', result.error);
                        }
                    }
                },
                error: (error) => {
                    this.isLoadingSignal.set(false);
                    this.characterBuilderService.unlockCharacter();
                    // Show notification modal with error and navigate when dismissed
                    this.showErrorAndNavigate('Erreur inattendue', `Une erreur s'est produite: ${error.message || 'Erreur inconnue'}`);
                },
            });
    }

    ngOnDestroy(): void {
        // Only stop watching if we are a participant (not a creator)
        if (this.userRoleService.isParticipant()) {
            this.roomStatusMonitorService.stopMonitoring();
        }

        // Additional cleanup
        this.destroy$.next();
        this.destroy$.complete();
        this.characterBuilderService.resetCharacter();
    }

    private startRoomStatusMonitoring(): void {
        const accessCode = this.gameSessionService.getAccessCode();

        this.roomStatusMonitorService
            .startMonitoring(accessCode, () => this.handleMissingAccessCode())
            .pipe(takeUntil(this.destroy$))
            .subscribe({
                error: () => {
                    this.showErrorAndNavigate('Erreur de surveillance', 'Erreur lors de la surveillance de la session');
                },
            });
    }

    private handleMissingAccessCode(): void {
        this.errorMessageSignal.set("Erreur: Code d'accès non trouvé. Veuillez retourner à l'écran précédent.");
        this.showErrorAndNavigate(
            "Code d'accès non trouvé",
            "Impossible de surveiller l'état de la session. Veuillez retourner à l'écran précédent.",
        );
    }

    private showErrorAndNavigate(title: string, message: string): void {
        this.isLoadingSignal.set(false);
        const targetRoute = this.userRoleService.isCreator() ? ROUTES.games : ROUTES.joinSession;
        this.notificationNavigationService.showErrorAndNavigate(title, message, targetRoute);
    }
}
