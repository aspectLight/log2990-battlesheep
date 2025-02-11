import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';
import { AVATARS } from '@app/constants/avatar-selection.constant';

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
    avatars: string[] = [];
    selectedAvatarId: string;

    get currentAvatar(): string | null {
        return this.avatars[this.currentIndex] || null;
    }

    ngOnInit(): void {
        this.fetchAvatars();
    }

    moveForward(): void {
        if (this.isAvatarDisabled) return;
        this.currentIndex = this.getNextIndex(this.currentIndex);
        this.selectAvatar(this.avatars[this.currentIndex]);
    }

    moveBackward(): void {
        if (this.isAvatarDisabled) return;
        this.currentIndex = this.getPreviousIndex(this.currentIndex);
        this.selectAvatar(this.avatars[this.currentIndex]);
    }

    private fetchAvatars(): void {
        this.avatars = AVATARS;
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
