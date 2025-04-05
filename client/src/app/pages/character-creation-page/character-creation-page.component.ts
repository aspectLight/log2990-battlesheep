import { CommonModule } from '@angular/common';
import { Component, DestroyRef, HostListener, OnDestroy, OnInit, Signal, computed, effect, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { AttributeToggleButtonsComponent } from '@app/components/attribute-toggle-buttons/attribute-toggle-buttons.component';
import { AvatarSelectionComponent } from '@app/components/avatar-selection/avatar-selection.component';
import { CharacterMetadataInputComponent } from '@app/components/character-metadata-input/character-metadata-input.component';
import { NotificationDialogComponent } from '@app/components/notification-dialog/notification-dialog.component';
import { RoomStatusNotificationComponent } from '@app/components/room-status-notification/room-status-notification.component';
import { CHARACTER_SESSION_NOTIFICATIONS } from '@app/constants/character-ui.constants';
import { CHARACTER_CREATION_NOTIFICATIONS } from '@app/constants/notification.constants';
import { ROUTES } from '@app/constants/routes.constants';
import { NotificationType, UserRole } from '@app/enums/connection.enum';
import { NavigationRequest } from '@app/interfaces/player.interface';
import { CharacterBuilderService } from '@app/services/character-builder/character-builder.service';
import { CharacterCreationService } from '@app/services/character-creation/character-creation.service';
import { GameSelectionService } from '@app/services/game-selection/game-selection.service';
import { LobbyFacadeService } from '@app/services/lobby-facade/lobby-facade.service';
import { NotificationNavigationService } from '@app/services/notification-navigation/notification-navigation.service';
import { NotificationService } from '@app/services/notification/notification.service';
import { WaitingRoomSocketService } from '@app/services/waiting-room-socket/waiting-room-socket.service';

import { RoomEndReason, RoomFailureReason } from '@common/dtos/room-event.dto';

@Component({
    selector: 'app-character-creation-page',
    imports: [
        CommonModule,
        AvatarSelectionComponent,
        CharacterMetadataInputComponent,
        AttributeToggleButtonsComponent,
        RoomStatusNotificationComponent,
        NotificationDialogComponent,
    ],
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
    readonly hasSelectedAvatar: Signal<boolean>;
    readonly hasValidName: Signal<boolean>;
    readonly hasSelectedVitalityAttribute: Signal<boolean>;
    readonly hasSelectedCombatAttribute: Signal<boolean>;

    readonly isRoomFull: Signal<boolean>;
    readonly isRoomLocked: Signal<boolean>;
    readonly isRoomAvailable: Signal<boolean>;

    readonly characterCreationService = inject(CharacterCreationService);
    private readonly destroyRef = inject(DestroyRef);
    private readonly gameSelectionService = inject(GameSelectionService);
    private readonly router = inject(Router);
    private readonly notificationService = inject(NotificationService);
    private readonly notificationNavService = inject(NotificationNavigationService);
    private readonly characterBuilderService = inject(CharacterBuilderService);
    private readonly waitingRoomSocketService = inject(WaitingRoomSocketService);
    private readonly lobbyFacade = inject(LobbyFacadeService);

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
        this.hasSelectedAvatar = computed(() => this.characterBuilderService.avatar() !== null);
        this.hasValidName = computed(() => this.characterBuilderService.isNameValid());
        this.hasSelectedVitalityAttribute = computed(() => this.characterBuilderService.isVitalityAttributeSelected());
        this.hasSelectedCombatAttribute = computed(() => this.characterBuilderService.isCombatAttributeSelected());

        this.isRoomFull = this.characterCreationService.isRoomFull;
        this.isRoomLocked = this.characterCreationService.isRoomLocked;
        this.isRoomAvailable = this.characterCreationService.isRoomAvailable;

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
        this.setupNavigationRequestHandling();
        this.setupGameStartedHandling();
        this.setupAdminLeftHandling();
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
        sessionStorage.removeItem(CharacterCreationPageComponent.refreshFlagKey);
        this.characterCreationService.cleanup();
    }

    private setupNavigationRequestHandling(): void {
        this.characterCreationService
            .getNavigationRequests()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe((request: NavigationRequest) => {
                this.handleNavigationRequest(request);
            });
    }

    private setupGameStartedHandling(): void {
        this.waitingRoomSocketService
            .onGameStarted()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                this.handleGameStarted();
            });
    }

    private setupAdminLeftHandling(): void {
        this.waitingRoomSocketService
            .onAdminLeftNotification()
            .pipe(takeUntilDestroyed(this.destroyRef))
            .subscribe(() => {
                this.handleRoomEnded(RoomEndReason.AdminLeft);
            });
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
        this.notificationService.showNotification(CHARACTER_CREATION_NOTIFICATIONS.pageRefreshed);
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

        if (!this.isRoomFull() && !this.isRoomLocked()) {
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

    private handleGameStarted(): void {
        try {
            sessionStorage.removeItem(CharacterCreationPageComponent.refreshFlagKey);
            const targetRoute = ROUTES.home;

            this.notificationNavService.showWarningAndNavigate(
                CHARACTER_SESSION_NOTIFICATIONS.gameAlreadyStarted.title,
                CHARACTER_SESSION_NOTIFICATIONS.gameAlreadyStarted.message,
                targetRoute,
            );

            this.gameSelectionService.clearSelection();
            this.characterCreationService.cleanup();
            const roomId = this.lobbyFacade.roomId();
            if (roomId) {
                this.lobbyFacade.leaveRoom(roomId).subscribe({
                    // eslint-disable-next-line @typescript-eslint/no-empty-function
                    error: () => {
                        // Handle or log leaveRoom error if necessary, prevent test crash
                        // console.error('Failed to leave room during game start handling:', err);
                    },
                });
                this.lobbyFacade.resetRoomState();
            }
            this.router.navigate([targetRoute]);
        } catch (error) {
            this.router.navigate([ROUTES.home]);
        }
    }

    private handleRoomEnded(roomEndReason: RoomEndReason): void {
        try {
            sessionStorage.removeItem(CharacterCreationPageComponent.refreshFlagKey);
            this.notificationNavService.showRoomEndedNotificationAndNavigate(roomEndReason, ROUTES.home);
            this.gameSelectionService.clearSelection();
            this.characterCreationService.cleanup();

            const roomId = this.lobbyFacade.roomId();
            if (roomId) {
                this.lobbyFacade.leaveRoom(roomId).subscribe({
                    // eslint-disable-next-line @typescript-eslint/no-empty-function
                    error: () => {
                        // Handle or log leaveRoom error if necessary, prevent test crash
                        // console.error('Failed to leave room during room end handling:', err);
                    },
                });
                this.lobbyFacade.resetRoomState();
            }
        } catch (error) {
            this.router.navigate([ROUTES.home]);
        }
    }
}
