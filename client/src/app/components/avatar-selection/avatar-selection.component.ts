import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { AvatarSelectionService } from '@app/services/avatar-selection.service';
import { CharacterAvatarDto } from '@common/dto/character-avatar.dto';

@Component({
    selector: 'app-avatar-selection',
    imports: [],
    templateUrl: './avatar-selection.component.html',
    styleUrl: './avatar-selection.component.scss',
})
export class AvatarSelectionComponent implements OnInit {
    @Output() avatarSelected = new EventEmitter<string>();
    @Input() isAvatarDisabled: boolean = false;

    currentIndex: number = 0;
    avatars: CharacterAvatarDto[] = [];
    selectedAvatarId: string | null = null;

    constructor(private avatarService: AvatarSelectionService) {}

    get currentAvatar(): CharacterAvatarDto | null {
        return this.avatars[this.currentIndex] || null;
    }

    ngOnInit(): void {
        this.fetchAvatars();
    }

    moveForward(): void {
        if (this.isAvatarDisabled) return;
        this.currentIndex = this.getNextIndex(this.currentIndex);
        this.selectAvatar(this.avatars[this.currentIndex].id);
    }

    moveBackward(): void {
        if (this.isAvatarDisabled) return;
        this.currentIndex = this.getPreviousIndex(this.currentIndex);
        this.selectAvatar(this.avatars[this.currentIndex].id);
    }

    private fetchAvatars(): void {
        this.avatarService.getAvailableAvatars().subscribe({
            next: (avatars: CharacterAvatarDto[]) => {
                this.avatars = avatars;
                if (avatars.length > 0) {
                    this.selectAvatar(avatars[0].id);
                }
            },
        });
    }

    private selectAvatar(avatarId: string): void {
        this.selectedAvatarId = avatarId;
        this.avatarSelected.emit(avatarId);
    }

    private getNextIndex(currentIndex: number): number {
        return (currentIndex + 1) % this.avatars.length;
    }

    private getPreviousIndex(currentIndex: number): number {
        return (currentIndex - 1 + this.avatars.length) % this.avatars.length;
    }
}
