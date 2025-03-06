import { Component, OnInit, signal } from '@angular/core';
import { CharacterBuilderService } from '@app/services/common/character-builder.service';
import { AVATAR_IMAGES_PATHS } from '@app/shared/constants/assets/images.constants';
import { AVATARS } from '@app/shared/constants/avatars.constant';
import { Avatar } from '@app/shared/enums/avatar.enum';

@Component({
    selector: 'app-avatar-selection',
    imports: [],
    templateUrl: './avatar-selection.component.html',
    styleUrl: './avatar-selection.component.scss',
})
export class AvatarSelectionComponent implements OnInit {
    readonly avatars = AVATARS;
    readonly selectedAvatar = this.characterBuilderService.avatar;
    readonly isAvatarDisabled = this.characterBuilderService.isCharacterLocked;

    private readonly currentIndexSignal = signal<number>(0);

    constructor(private readonly characterBuilderService: CharacterBuilderService) {}

    get currentIndex(): number {
        return this.currentIndexSignal();
    }

    get currentAvatarImage(): string {
        return AVATAR_IMAGES_PATHS[this.currentAvatarType];
    }

    get currentAvatarType(): Avatar {
        return this.avatars[this.currentIndex] as Avatar;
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
        this.currentIndexSignal.set(nextIndex);
        this.selectAvatar(this.avatars[nextIndex]);
    }

    moveBackward(): void {
        if (this.isAvatarDisabled()) return;

        const prevIndex = this.getPreviousIndex(this.currentIndex);
        this.currentIndexSignal.set(prevIndex);
        this.selectAvatar(this.avatars[prevIndex]);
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
