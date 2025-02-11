import { Component, EventEmitter, Input, OnInit, Output } from '@angular/core';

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
    selectedAvatarId: string | null = null;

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
        this.avatars = [
            'https://images.unsplash.com/photo-1506748686214-e9df14d4d9d0',
            'https://images.unsplash.com/photo-1518770660439-4636190af475',
            'https://images.unsplash.com/photo-1508921912186-1d1a45ebb3c1',
            'https://images.unsplash.com/photo-1500530855697-b586d89ba3ee',
            'https://images.unsplash.com/photo-1532298229144-0ec0c57515c7',
            'https://images.unsplash.com/photo-1498579809087-ef1e558fd1d8',
            'https://images.unsplash.com/photo-1506748686214-e9df14d4d9d0',
        ];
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
