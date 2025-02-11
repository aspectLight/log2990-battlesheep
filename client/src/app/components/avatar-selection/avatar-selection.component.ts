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
            'assets/shared/avatars/blue-archer.gif',
            'assets/shared/avatars/blue-pawn.gif',
            'assets/shared/avatars/blue-warrior.gif',
            'assets/shared/avatars/dead.gif',
            'assets/shared/avatars/goblin-tnt.gif',
            'assets/shared/avatars/goblin-torch.gif',
            'assets/shared/avatars/red-pawn.gif',
            'assets/shared/avatars/red-warrior.gif',
            'assets/shared/avatars/sheep.gif',
            'assets/shared/avatars/goblin-tnt.gif',
            'assets/shared/avatars/yellow-pawn.gif',
            'assets/shared/avatars/yellow-warrior.gif',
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
