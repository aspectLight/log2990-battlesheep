import { CommonModule } from '@angular/common';
import { Component, WritableSignal, computed, inject, signal } from '@angular/core';
import { AvatarWatchService } from '@app/services/character/avatar-watch.service';
import { CharacterBuilderService } from '@app/services/character/character-builder.service';
import { AVATAR_IMAGES_PATHS } from '@app/shared/constants/assets/images.constants';
import { AVATARS } from '@app/shared/constants/avatars.constant';
import { Avatar } from '@common/enums/avatar.enum';

interface AvatarOwner {
    name: string;
}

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
    readonly isCurrentAvatarTaken = computed(() => this.avatarWatchService.isAvatarTaken(this.currentAvatarType()));
    readonly currentAvatarOwner = computed<AvatarOwner | null>(() => {
        const playerName = this.avatarWatchService.getPlayerNameUsingAvatar(this.currentAvatarType());
        return playerName ? { name: playerName } : null;
    });

    private readonly characterBuilderService = inject(CharacterBuilderService);
    private readonly avatarWatchService = inject(AvatarWatchService);

    private readonly currentIndexSignal: WritableSignal<number> = signal(0);

    constructor() {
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

        const newAvatar = this.avatars[newIndex] as Avatar;
        if (!this.avatarWatchService.isAvatarTaken(newAvatar)) {
            this.selectAvatar(newAvatar);
        }
    }

    private selectAvatar(avatar: Avatar): void {
        this.characterBuilderService.updateAvatar(avatar);
    }

    private getNextIndex(): number {
        return (this.currentIndex() + 1) % this.avatars.length;
    }

    private getPreviousIndex(): number {
        return (this.currentIndex() - 1 + this.avatars.length) % this.avatars.length;
    }
}
