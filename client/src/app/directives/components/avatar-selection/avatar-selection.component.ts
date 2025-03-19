import { CommonModule } from '@angular/common';
import { Component, WritableSignal, computed, inject, signal } from '@angular/core';
import { AVATARS } from '@app/constants/character-config.constants';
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

    readonly currentIndex = computed(() => this.currentIndexSignal());
    readonly currentAvatarType = computed(() => this.avatars[this.currentIndex()] as Avatar);
    readonly currentAvatarImage = computed(() => AVATAR_IMAGES_PATHS[this.currentAvatarType()]);
    readonly selectedAvatar = computed(() => this.characterBuilderService.avatar());
    readonly isDisabled = computed(() => this.characterBuilderService.isCharacterLocked());
    readonly isCurrentAvatarAvailable = computed(() => this.avatarAvailability.isAvatarAvailable(this.currentAvatarType()));
    readonly currentAvatarOwner = computed(() => this.avatarAvailability.getAvatarOwner(this.currentAvatarType()));

    private readonly currentIndexSignal: WritableSignal<number> = signal(0);
    private readonly avatarAvailability = inject(AvatarAvailabilityService);
    private readonly lobbyFacade = inject(LobbyFacadeService);

    constructor(private readonly characterBuilderService: CharacterBuilderService) {
        this.initializeSelectedAvatar();
    }

    moveForward(): void {
        if (this.isDisabled()) return;
        this.moveToIndex(this.getNextIndex());
    }

    moveBackward(): void {
        if (this.isDisabled()) return;
        this.moveToIndex(this.getPreviousIndex());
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
        const newAvatar = this.avatars[newIndex];
        this.selectAvatar(newAvatar);
    }

    private selectAvatar(avatar: Avatar): void {
        if (this.avatarAvailability.isAvatarAvailable(avatar)) {
            this.characterBuilderService.updateAvatar(avatar);

            const roomId = this.lobbyFacade.roomId();
            if (roomId) {
                this.avatarAvailability.claimAvatar(roomId, avatar).then((success) => {
                    if (!success) {
                        this.findAndSelectNextAvailableAvatar();
                    }
                });
            }
        } else {
            this.findAndSelectNextAvailableAvatar();
        }
    }

    private findAndSelectNextAvailableAvatar(): void {
        const startIndex = this.currentIndex();
        let index = this.getNextIndex();

        while (index !== startIndex) {
            const avatar = this.avatars[index];
            if (this.avatarAvailability.isAvatarAvailable(avatar)) {
                this.moveToIndex(index);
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
}
