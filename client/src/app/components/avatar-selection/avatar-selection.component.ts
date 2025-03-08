import { CommonModule } from '@angular/common';
import { Component, OnInit, computed, signal } from '@angular/core';
import { AvatarWatchService } from '@app/services/character/avatar-watch.service';
import { CharacterBuilderService } from '@app/services/character/character-builder.service';
import { AVATAR_IMAGES_PATHS } from '@app/shared/constants/assets/images.constants';
import { AVATARS } from '@app/shared/constants/avatars.constant';
import { Avatar } from '@common/enums/avatar.enum';

@Component({
    selector: 'app-avatar-selection',
    imports: [CommonModule],
    templateUrl: './avatar-selection.component.html',
    styleUrl: './avatar-selection.component.scss',
})
export class AvatarSelectionComponent implements OnInit {
    readonly avatars = AVATARS;
    readonly selectedAvatar = this.characterBuilderService.avatar;
    readonly isAvatarDisabled = this.characterBuilderService.isCharacterLocked;

    readonly isCurrentAvatarTaken = computed(() => {
        return this.avatarWatchService.isAvatarTaken(this.currentAvatarType);
    });

    readonly currentAvatarOwner = computed(() => {
        const playerName = this.avatarWatchService.getPlayerNameUsingAvatar(this.currentAvatarType);
        return playerName ? { name: playerName } : null;
    });

    private readonly currentIndexSignal = signal<number>(0);

    constructor(
        private readonly characterBuilderService: CharacterBuilderService,
        private readonly avatarWatchService: AvatarWatchService,
    ) {}

    get currentIndex(): number {
        return this.currentIndexSignal();
    }

    get currentAvatarImage(): string {
        return AVATAR_IMAGES_PATHS[this.currentAvatarType];
    }

    get currentAvatarType(): Avatar {
        return this.avatars[this.currentIndex] as Avatar;
    }

    get isDisabled(): boolean {
        return this.isAvatarDisabled();
    }

    ngOnInit(): void {
        const currentAvatar = this.selectedAvatar();
        if (currentAvatar) {
            const index = this.avatars.indexOf(currentAvatar);
            if (index !== -1) {
                this.currentIndexSignal.set(index);
            }
        }
    }

    moveForward(): void {
        if (this.isAvatarDisabled()) return;

        const nextIndex = this.getNextIndex(this.currentIndex);

        // Update the display index regardless of whether the avatar is taken
        this.currentIndexSignal.set(nextIndex);

        // Only update the selected avatar if it's not already taken
        const avatar = this.avatars[nextIndex] as Avatar;
        if (!this.avatarWatchService.isAvatarTaken(avatar)) {
            this.selectAvatar(avatar);
        } else {
            // eslint-disable-next-line no-console
            console.log(`[AvatarSelection] Not selecting taken avatar: ${avatar}`);
        }
    }

    moveBackward(): void {
        if (this.isAvatarDisabled()) return;

        const prevIndex = this.getPreviousIndex(this.currentIndex);

        // Update the display index regardless of whether the avatar is taken
        this.currentIndexSignal.set(prevIndex);

        // Only update the selected avatar if it's not already taken
        const avatar = this.avatars[prevIndex] as Avatar;
        if (!this.avatarWatchService.isAvatarTaken(avatar)) {
            this.selectAvatar(avatar);
        } else {
            // eslint-disable-next-line no-console
            console.log(`[AvatarSelection] Not selecting taken avatar: ${avatar}`);
        }
    }

    private selectAvatar(avatar: Avatar): void {
        this.characterBuilderService.updateAvatar(avatar);
    }

    private getNextIndex(currentIndex: number): number {
        return (currentIndex + 1) % this.avatars.length;
    }

    private getPreviousIndex(currentIndex: number): number {
        return (currentIndex - 1 + this.avatars.length) % this.avatars.length;
    }
}
