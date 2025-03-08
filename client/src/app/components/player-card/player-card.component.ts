import { CommonModule } from '@angular/common';
import { Component, computed, input, output } from '@angular/core';
import { WaitingRoomPlayer } from '@app/services/waiting-room/waiting-room.service';
import { AVATAR_IMAGES_PATHS } from '@app/shared/constants/assets/images.constants';
import { Attribute } from '@common/enums/attribute.enum';
import { Avatar } from '@common/enums/avatar.enum';

@Component({
    selector: 'app-player-card',
    imports: [CommonModule],
    templateUrl: './player-card.component.html',
    styleUrl: './player-card.component.scss',
})
export class PlayerCardComponent {
    readonly removePlayer = output<string>();

    readonly playerData = input.required<WaitingRoomPlayer>();
    readonly hostId = input<string | null>(null);
    readonly isMe = input<boolean>(false);
    readonly isAdmin = input<boolean>(false);

    readonly player = computed(() => this.playerData());
    readonly playerName = computed(() => this.player().name);
    readonly playerAvatar = computed(() => {
        const avatar = this.player().avatar;
        return avatar ? AVATAR_IMAGES_PATHS[avatar as Avatar] : null;
    });
    readonly attributeModifier = computed(() => this.player().attributeModifier);
    readonly attributes = computed(() => this.player().attributes);
    readonly attributeKeys = computed(() => Object.keys(this.attributes()).map((key) => key as Attribute));
    readonly isHost = computed(() => this.hostId() !== null && this.player().id === this.hostId());
    readonly showRemoveButton = computed(() => this.isAdmin() && !this.isMe() && !this.isHost());

    getAttributeValue(attribute: Attribute): number {
        return this.attributes()[attribute];
    }

    getAttributeLabel(attribute: Attribute): string {
        return attribute.charAt(0).toUpperCase() + attribute.slice(1).toLowerCase();
    }

    onRemovePlayer(): void {
        this.removePlayer.emit(this.player().id);
    }
}
