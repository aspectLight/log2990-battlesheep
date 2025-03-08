import { CommonModule } from '@angular/common';
import { ChangeDetectionStrategy, Component, DestroyRef, OnDestroy, OnInit, Signal, inject } from '@angular/core';
import { takeUntilDestroyed } from '@angular/core/rxjs-interop';
import { Router } from '@angular/router';
import { AttributeToggleButtonsComponent } from '@app/directives/components/character-creation/attribute-toggle-buttons/attribute-toggle-buttons.component';
import { AvatarSelectionComponent } from '@app/directives/components/character-creation/avatar-selection/avatar-selection.component';
import { CharacterMetadataInputComponent } from '@app/directives/components/character-creation/character-metadata-input/character-metadata-input.component';
import { NotificationDialogComponent } from '@app/directives/components/common/notification-dialog/notification-dialog.component';
import { CHARACTER_CREATION_TITLES, CharacterCreationService, NavigationRequest } from '@app/services/character/character-creation.service';
import { NotificationNavigationService } from '@app/services/notification/notification.service';
import { UserRole } from '@app/services/user/user-role.service';

@Component({
    selector: 'app-character-creation-page',
    imports: [CommonModule, AvatarSelectionComponent, CharacterMetadataInputComponent, AttributeToggleButtonsComponent, NotificationDialogComponent],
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

    private readonly destroyRef = inject(DestroyRef);
    private readonly characterCreationService = inject(CharacterCreationService);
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
    }

    ngOnInit(): void {
        this.characterCreationService.initializeForParticipant(this.destroyRef);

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
        const targetRoute = this.characterCreationService.getReturnRoute();
        this.router.navigate([targetRoute]);
    }

    createCharacter(): void {
        this.characterCreationService.createCharacter(this.destroyRef);
    }

    ngOnDestroy(): void {
        this.characterCreationService.cleanup();
    }

    private handleNavigationRequest(request: NavigationRequest): void {
        if (request.error) {
            this.notificationService.showErrorAndNavigate(request.error.title, request.error.message, request.route);
        } else {
            this.router.navigate([request.route]);
        }
    }
}
