import { CommonModule } from '@angular/common';
import { Component, DestroyRef, OnDestroy, OnInit, Signal, computed, effect, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { CHARACTER_SESSION_NOTIFICATIONS } from '@app/constants/character-ui.constants';
import { ROUTES } from '@app/constants/routes.constants';
import { AttributeToggleButtonsComponent } from '@app/directives/components/attribute-toggle-buttons/attribute-toggle-buttons.component';
import { AvatarSelectionComponent } from '@app/directives/components/avatar-selection/avatar-selection.component';
import { CharacterMetadataInputComponent } from '@app/directives/components/character-metadata-input/character-metadata-input.component';
import { NotificationType, UserRole } from '@app/enums/connection.enum';
import { NavigationRequest } from '@app/interfaces/player.interface';
import { CharacterCreationService } from '@app/services/character-creation.service';
import { GameSelectionService } from '@app/services/game-selection.service';
import { NotificationService } from '@app/services/notification.service';

@Component({
    selector: 'app-character-creation-page',
    imports: [CommonModule, AvatarSelectionComponent, CharacterMetadataInputComponent, AttributeToggleButtonsComponent],
    templateUrl: './character-creation-page.component.html',
    styleUrl: './character-creation-page.component.scss',
})
export class CharacterCreationPageComponent implements OnInit, OnDestroy {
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
    private readonly gameSelectionService = inject(GameSelectionService);
    private readonly router = inject(Router);
    private readonly notificationService = inject(NotificationService);

    constructor() {
        this.isCharacterLocked = this.characterCreationService.isCharacterLocked;
        this.isCharacterValid = this.characterCreationService.isCharacterValid;
        this.errorMessage = this.characterCreationService.errorMessage;
        this.isLoading = this.characterCreationService.isLoading;
        this.userRole = this.characterCreationService.userRole;
        this.isAvatarTaken = this.characterCreationService.isAvatarTaken;
        this.canCreateCharacter = this.characterCreationService.canCreateCharacter;
        this.sessionErrorMessage = this.characterCreationService.sessionErrorMessage;
        this.sessionLoading = this.characterCreationService.sessionLoading;
        this.hasRoom = this.characterCreationService.hasRoom;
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

    onReturn(): void {
        this.gameSelectionService.clearSelection();

        const targetRoute = this.characterCreationService.getReturnRoute();
        this.router.navigate([targetRoute]);
    }

    createCharacter(): void {
        try {
            this.characterCreationService
                .handleCharacterCreation()
                .pipe(takeUntilDestroyed(this.destroyRef))
                .subscribe({
                    next: () => {
                        this.router.navigate([ROUTES.waitingRoom]);
                    },
                    error: (error) => {
                        this.handleSessionError(error);
                    },
                });
        } catch (error) {
            this.handleSessionError(error as Error);
        }
    }

    ngOnDestroy(): void {
        this.characterCreationService.cleanup();
    }

    private monitorSessionErrors(): void {
        effect(() => {
            const errorMsg = this.sessionErrorMessage();
            if (errorMsg) {
                this.handleSessionError(new Error(errorMsg));
            }
        });
    }

    private handleSessionError(error: Error): void {
        const errorMessage = error?.message;
        const targetRoute = this.characterCreationService.getReturnRoute();

        this.notificationService.showNotification(CHARACTER_SESSION_NOTIFICATIONS.sessionError(errorMessage));
        this.router.navigate([targetRoute]);

        this.gameSelectionService.clearSelection();
    }

    private handleNavigationRequest(request: NavigationRequest): void {
        if (request.error) {
            this.notificationService.showNotification({
                type: NotificationType.Error,
                title: request.error.title,
                message: request.error.message,
                dismissable: true,
            });
            this.router.navigate([request.route]);
        } else {
            this.router.navigate([request.route]);
        }
    }
}
