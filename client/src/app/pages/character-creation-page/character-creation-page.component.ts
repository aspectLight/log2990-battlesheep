import { CommonModule } from '@angular/common';
import { Component, DestroyRef, HostListener, OnDestroy, OnInit, Signal, computed, effect, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { CHARACTER_SESSION_NOTIFICATIONS } from '@app/constants/character-ui.constants';
import { ROUTES } from '@app/constants/routes.constants';
import { AttributeToggleButtonsComponent } from '@app/directives/components/attribute-toggle-buttons/attribute-toggle-buttons.component';
import { AvatarSelectionComponent } from '@app/directives/components/avatar-selection/avatar-selection.component';
import { CharacterMetadataInputComponent } from '@app/directives/components/character-metadata-input/character-metadata-input.component';
import { NotificationType, UserRole } from '@app/enums/connection.enum';
import { NavigationRequest } from '@app/interfaces/player.interface';
import { CharacterCreationService } from '@app/services/character-creation/character-creation.service';
import { GameSelectionService } from '@app/services/game-selection/game-selection.service';
import { NotificationService } from '@app/services/notification/notification.service';
import { RoomFailureReason } from '@common/dtos/room-event.dto';

@Component({
    selector: 'app-character-creation-page',
    imports: [CommonModule, AvatarSelectionComponent, CharacterMetadataInputComponent, AttributeToggleButtonsComponent],
    templateUrl: './character-creation-page.component.html',
    styleUrl: './character-creation-page.component.scss',
})
export class CharacterCreationPageComponent implements OnInit, OnDestroy {
    private static readonly refreshFlagKey = 'characterCreationRefreshFlag';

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
    readonly errorReason: Signal<RoomFailureReason | null>;
    readonly isCharacterConfirmed: Signal<boolean>;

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
        this.errorReason = this.characterCreationService.errorReason;
        this.isCharacterConfirmed = this.characterCreationService.isCharacterConfirmed;

        this.monitorSessionErrors();
    }

    @HostListener('window:beforeunload', ['$event'])
    onBeforeUnload(): void {
        if (this.userRole() === UserRole.Participant) {
            sessionStorage.setItem(CharacterCreationPageComponent.refreshFlagKey, 'true');
        }
    }

    ngOnInit(): void {
        this.checkForRefresh();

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

    isRoomFull(): boolean {
        return this.characterCreationService.isRoomFull();
    }

    isRoomLocked(): boolean {
        return this.characterCreationService.isRoomLocked();
    }

    ngOnDestroy(): void {
        sessionStorage.removeItem(CharacterCreationPageComponent.refreshFlagKey);
        this.characterCreationService.cleanup();
    }

    private checkForRefresh(): void {
        const refreshFlag = sessionStorage.getItem(CharacterCreationPageComponent.refreshFlagKey);

        if (refreshFlag && this.userRole() === UserRole.Participant) {
            sessionStorage.removeItem(CharacterCreationPageComponent.refreshFlagKey);

            this.redirectToHomeOnRefresh();
        } else if (refreshFlag) {
            sessionStorage.removeItem(CharacterCreationPageComponent.refreshFlagKey);
        }
    }

    private redirectToHomeOnRefresh(): void {
        this.router.navigate([ROUTES.home]);

        this.notificationService.showNotification({
            type: NotificationType.Warning,
            title: 'Page Refreshed',
            message: 'You were redirected because the character creation page was refreshed.',
            dismissable: true,
        });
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

        if (this.isRoomFull()) {
            this.notificationService.showNotification({
                type: NotificationType.Error,
                title: 'Room Full',
                message: 'The room has reached the maximum number of players. Please try joining another session.',
                dismissable: true,
            });
        } else if (this.isRoomLocked()) {
            this.notificationService.showNotification({
                type: NotificationType.Error,
                title: 'Room Locked',
                message: 'The room has been locked by the host and is not accepting new players.',
                dismissable: true,
            });
        } else {
            this.notificationService.showNotification(CHARACTER_SESSION_NOTIFICATIONS.sessionError(errorMessage));
        }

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
