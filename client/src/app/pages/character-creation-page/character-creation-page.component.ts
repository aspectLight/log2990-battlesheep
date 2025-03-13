import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnDestroy, OnInit, Signal, computed, effect, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { ROUTES } from '@app/constants/routes.constants';
import { AttributeToggleButtonsComponent } from '@app/directives/components/attribute-toggle-buttons/attribute-toggle-buttons.component';
import { AvatarSelectionComponent } from '@app/directives/components/avatar-selection/avatar-selection.component';
import { CharacterMetadataInputComponent } from '@app/directives/components/character-metadata-input/character-metadata-input.component';
import { CHARACTER_CREATION_TITLES, CharacterCreationService, NavigationRequest } from '@app/services/character-creation.service';
import { CharacterSessionService } from '@app/services/character-session.service';
import { GameSelectionService } from '@app/services/game-selection.service';
import { NotificationNavigationService } from '@app/services/notification.service';
import { UserRole } from '@app/services/user-role.service';

@Component({
    selector: 'app-character-creation-page',
    imports: [CommonModule, AvatarSelectionComponent, CharacterMetadataInputComponent, AttributeToggleButtonsComponent],
    templateUrl: './character-creation-page.component.html',
    styleUrl: './character-creation-page.component.scss',
    changeDetection: ChangeDetectionStrategy.OnPush,
})
export class CharacterCreationPageComponent implements OnInit, OnDestroy {
    readonly characterCreationTitles = CHARACTER_CREATION_TITLES;
    readonly validCreatorCharacterTitle = CHARACTER_CREATION_TITLES.creator;
    readonly validParticipantCharacterTitle = CHARACTER_CREATION_TITLES.participant;

    readonly isCharacterLocked: Signal<boolean>;
    readonly isCharacterValid: Signal<boolean>;
    readonly errorMessage: Signal<string | null>;
    readonly isLoading: Signal<boolean>;
    readonly userRole: Signal<UserRole>;
    readonly isAvatarTaken: Signal<boolean>;
    readonly canCreateCharacter: Signal<boolean>;
    readonly sessionErrorMessage: Signal<string | null>;
    readonly sessionLoading: Signal<boolean>;
    readonly hasRoom: Signal<boolean>;
    readonly hasSelectedGame: Signal<boolean>;

    private readonly destroyRef = inject(DestroyRef);
    private readonly characterCreationService = inject(CharacterCreationService);
    private readonly characterSessionService = inject(CharacterSessionService);
    private readonly gameSelectionService = inject(GameSelectionService);
    private readonly router = inject(Router);
    private readonly notificationService = inject(NotificationNavigationService);

    constructor() {
        this.isCharacterLocked = this.characterCreationService.isCharacterLocked;
        this.isCharacterValid = this.characterCreationService.isCharacterValid;
        this.errorMessage = this.characterCreationService.errorMessage;
        this.isLoading = this.characterCreationService.isLoading;
        this.userRole = this.characterCreationService.userRole;
        this.isAvatarTaken = this.characterCreationService.isAvatarTaken;
        this.canCreateCharacter = this.characterCreationService.canCreateCharacter;
        this.sessionErrorMessage = this.characterSessionService.errorMessage;
        this.sessionLoading = this.characterSessionService.isLoading;
        this.hasRoom = this.characterSessionService.hasRoom;
        this.hasSelectedGame = computed(() => this.gameSelectionService.selectedGameId() !== null);

        this.monitorSessionErrors();
    }

    ngOnInit(): void {
        this.characterCreationService
            .getNavigationRequests()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((request: NavigationRequest) => {
                this.handleNavigationRequest(request);
            });
    }

    getButtonTitle(): string {
        return this.characterCreationService.getButtonTitle();
    }

    onReturn(): void {
        this.gameSelectionService.clearSelection();

        const targetRoute = this.characterCreationService.getReturnRoute();
        this.router.navigate([targetRoute]);
    }

    createCharacter(): void {
        this.characterSessionService
            .createRoomWithCharacter()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe({
                next: () => {
                    this.router.navigate([ROUTES.waitingRoom]);
                },
                error: (error) => {
                    this.handleSessionError(error);
                },
            });
    }

    ngOnDestroy(): void {
        this.characterCreationService.cleanup();
        this.characterSessionService.cleanup();
    }
    /**
     * Monitors session service errors and handles them with notifications
     */
    private monitorSessionErrors(): void {
        effect(() => {
            const errorMsg = this.sessionErrorMessage();
            if (errorMsg) {
                this.handleSessionError(new Error(errorMsg));
            }
        });
    }

    /**
     * Handles session errors by showing notifications and navigating back
     * @param error The error that occurred
     */
    private handleSessionError(error: Error): void {
        const errorMessage = error?.message || 'An unknown error occurred';
        const targetRoute = this.characterCreationService.getReturnRoute();

        this.notificationService.showErrorAndNavigate('Error Creating Session', errorMessage, targetRoute);

        this.gameSelectionService.clearSelection();
    }

    private handleNavigationRequest(request: NavigationRequest): void {
        if (request.error) {
            this.notificationService.showErrorAndNavigate(request.error.title, request.error.message, request.route);
        } else {
            this.router.navigate([request.route]);
        }
    }
}
