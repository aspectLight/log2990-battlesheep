import { CommonModule } from '@angular/common';
import { Component, Signal, computed, input, output } from '@angular/core';
import { WaitingRoomPlayer } from '@app/services/waiting-room/waiting-room.service';
import { AVATAR_IMAGES_PATHS } from '@app/shared/constants/assets/images.constants';
import { Attribute } from '@common/enums/attribute.enum';

@Component({
    selector: 'app-waiting-room-player-card',
    imports: [CommonModule],
    templateUrl: './waiting-room-player-card.component.html',
    styleUrl: './waiting-room-player-card.component.scss',
})
export class WaitingRoomPlayerCardComponent {
    readonly removePlayer = output<string>();

    readonly playerData = input.required<WaitingRoomPlayer>();

    readonly hostId = input<string | null>(null);
    readonly isMe = input<boolean>(false);
    readonly isAdmin = input<boolean>(false);

    readonly player: Signal<WaitingRoomPlayer>;
    readonly playerName: Signal<string>;
    readonly playerAvatar: Signal<string | null>;
    readonly attributeModifier: Signal<Attribute>;
    readonly attributes: Signal<Record<Attribute, number>>;
    readonly attributeKeys: Signal<Attribute[]>;
    readonly isHost: Signal<boolean>;
    readonly showRemoveButton: Signal<boolean>;

    constructor() {
        this.player = computed(() => this.playerData());
        this.playerName = computed(() => this.player().name);
        this.playerAvatar = computed(() => {
            const avatar = this.player().avatar;
            return avatar ? AVATAR_IMAGES_PATHS[avatar] : null;
        });

        this.attributeModifier = computed(() => this.player().attributeModifier);
        this.attributes = computed(() => this.player().attributes);
        this.attributeKeys = computed(() => Object.keys(this.attributes()).map((key) => key as Attribute));

        this.isHost = computed(() => this.hostId() !== null && this.player().id === this.hostId());
        this.showRemoveButton = computed(() => this.isAdmin() && !this.isMe() && !this.isHost());
    }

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
