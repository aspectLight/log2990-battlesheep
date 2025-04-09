import { CommonModule } from '@angular/common';
import { Component, WritableSignal, computed, signal } from '@angular/core';
import { AVATARS, AVATAR_DISPLAY_NAMES, AVATAR_LORE } from '@app/constants/character-config.constants';
import { AVATAR_SELECTION_UI } from '@app/constants/character-ui.constants';
import { AVATAR_IMAGES_PATHS } from '@app/constants/images.constants';
import { AvatarAvailabilityService } from '@app/services/avatar-availability/avatar-availability.service';
import { CharacterBuilderService } from '@app/services/character-builder/character-builder.service';
import { LobbyFacadeService } from '@app/services/lobby-facade/lobby-facade.service';

import { Avatar } from '@common/enums/avatar.enum';

@Component({
    selector: 'app-avatar-selection',
    imports: [CommonModule],
    templateUrl: './avatar-selection.component.html',
    styleUrl: './avatar-selection.component.scss',
})
export class AvatarSelectionComponent {
    readonly avatars = AVATARS;
    readonly avatarDisplayNames = AVATAR_DISPLAY_NAMES;
    readonly avatarLore = AVATAR_LORE;

    readonly showLore = signal(false);
    readonly isLoreExpanded = signal(false);
    readonly currentIndex = computed(() => this.currentIndexSignal());
    readonly currentAvatarType = computed(() => this.avatars[this.currentIndex()]);
    readonly currentAvatarImage = computed(() => AVATAR_IMAGES_PATHS[this.currentAvatarType()]);
    readonly selectedAvatar = computed(() => this.characterBuilderService.avatar());
    readonly isDisabled = computed(() => this.characterBuilderService.isCharacterLocked());
    readonly isCurrentAvatarAvailable = computed(() => this.avatarAvailability.isAvatarAvailable(this.currentAvatarType()));
    readonly currentAvatarOwner = computed(() => this.avatarAvailability.getAvatarOwner(this.currentAvatarType()));
    readonly isCurrentAvatarSelected = computed(() => this.selectedAvatar() !== null && this.currentAvatarType() === this.selectedAvatar());
    readonly hasSelectedAvatar = computed(() => this.selectedAvatar() !== null);
    readonly canSelectCurrentAvatar = computed(() => this.isCurrentAvatarAvailable() && this.isSelectableWhenAvailable());
    readonly currentAvatarTooltip = computed(() => this.getAvatarTooltip());
    readonly currentAvatarCursorStyle = computed(() =>
        this.canSelectCurrentAvatar() ? AVATAR_SELECTION_UI.pointerCursor : AVATAR_SELECTION_UI.defaultCursor,
    );

    private readonly isSelectableWhenAvailable = computed(() => !this.isDisabled() && !this.isCurrentAvatarSelected());
    private readonly currentIndexSignal: WritableSignal<number> = signal(0);

    constructor(
        private readonly lobbyFacade: LobbyFacadeService,
        private readonly characterBuilderService: CharacterBuilderService,
        private readonly avatarAvailability: AvatarAvailabilityService,
    ) {
        this.initializeSelectedAvatar();
    }

    readonly isAvatarAvailable = (avatar: Avatar) => this.avatarAvailability.isAvatarAvailable(avatar);

    readonly isDotUnavailable = (avatar: Avatar) => !this.isAvatarAvailable(avatar) && this.selectedAvatar() !== avatar;

    moveForward(): void {
        if (this.isDisabled()) {
            return;
        }
        this.moveToIndex(this.getNextIndex());
    }

    moveBackward(): void {
        if (this.isDisabled()) {
            return;
        }
        this.moveToIndex(this.getPreviousIndex());
    }

    selectCurrentAvatar(): void {
        if (!this.canSelectCurrentAvatar()) {
            return;
        }
        this.selectAvatar(this.currentAvatarType());
    }

    selectDot(index: number): void {
        if (this.isDisabled()) {
            return;
        }
        this.moveToIndex(index);
    }

    getAvatarName(avatar: Avatar): string {
        return this.avatarDisplayNames[avatar];
    }

    getAvatarLore(avatar: Avatar): string {
        return this.avatarLore[avatar];
    }

    toggleLoreDisplay(): void {
        this.showLore.update((value) => !value);
    }

    toggleLoreExpansion(): void {
        this.isLoreExpanded.update((value) => !value);
    }

    private initializeSelectedAvatar(): void {
        const currentAvatar = this.selectedAvatar();
        if (currentAvatar) {
            const index = this.avatars.indexOf(currentAvatar);
            if (index !== -1) {
                this.currentIndexSignal.set(index);
            }
        }
    }

    private moveToIndex(newIndex: number): void {
        this.currentIndexSignal.set(newIndex);
    }

    private selectAvatar(avatar: Avatar): void {
        if (!this.avatarAvailability.isAvatarAvailable(avatar)) {
            this.findAndSelectNextAvailableAvatar();
            return;
        }

        this.characterBuilderService.updateAvatar(avatar);
        this.attemptClaimAvatar(avatar);
    }

    private attemptClaimAvatar(avatar: Avatar): void {
        const roomId = this.lobbyFacade.roomId();
        if (!roomId) {
            return;
        }

        this.avatarAvailability.claimAvatar(roomId, avatar).then((success) => {
            if (!success) {
                this.findAndSelectNextAvailableAvatar();
            }
        });
    }

    private findAndSelectNextAvailableAvatar(): void {
        const startIndex = this.currentIndex();
        let index = this.getNextIndex();

        while (index !== startIndex) {
            const avatar = this.avatars[index];
            if (this.avatarAvailability.isAvatarAvailable(avatar)) {
                this.moveToIndex(index);
                this.selectAvatar(avatar);
                return;
            }
            index = (index + 1) % this.avatars.length;
        }
    }

    private getNextIndex(): number {
        return (this.currentIndex() + 1) % this.avatars.length;
    }

    private getPreviousIndex(): number {
        return (this.currentIndex() - 1 + this.avatars.length) % this.avatars.length;
    }

    private getAvatarTooltip(): string {
        return this.canSelectCurrentAvatar()
            ? `${AVATAR_SELECTION_UI.tooltipPrefix}${this.getAvatarName(this.currentAvatarType())}`
            : this.getAvatarName(this.currentAvatarType());
    }
}
