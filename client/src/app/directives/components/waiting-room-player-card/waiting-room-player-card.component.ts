import { CommonModule } from '@angular/common';
import { Component, Signal, computed, input, output } from '@angular/core';
import { PLAYER_LABELS } from '@app/constants/game-ui.constants';
import { AVATAR_IMAGES_PATHS } from '@app/constants/images.constants';
import { isCompleteParticipant } from '@app/guards/participant.guard';
import { LobbyParticipant } from '@app/models/participants';
import { Attribute } from '@common/enums/attribute.enum';

@Component({
    selector: 'app-waiting-room-player-card',
    imports: [CommonModule],
    templateUrl: './waiting-room-player-card.component.html',
    styleUrl: './waiting-room-player-card.component.scss',
})
export class WaitingRoomPlayerCardComponent {
    readonly removePlayer = output<string>();
    readonly playerData = input.required<LobbyParticipant>();
    readonly hostId = input<string | null>(null);
    readonly isMe = input<boolean>(false);
    readonly isAdmin = input<boolean>(false);

    readonly player: Signal<LobbyParticipant>;
    readonly isComplete: Signal<boolean>;
    readonly playerName: Signal<string>;
    readonly playerAvatar: Signal<string | null>;
    readonly attributeModifier: Signal<Attribute | null>;
    readonly attributes: Signal<Record<Attribute, number> | null>;
    readonly attributeKeys: Signal<Attribute[]>;
    readonly isHost: Signal<boolean>;
    readonly showRemoveButton: Signal<boolean>;

    protected readonly playerLabels = PLAYER_LABELS;

    constructor() {
        this.player = computed(() => this.playerData());
        this.isComplete = computed(() => isCompleteParticipant(this.player()));
        this.playerName = computed(() => {
            const player = this.player();
            return isCompleteParticipant(player) ? player.name : PLAYER_LABELS.waitingPlayer;
        });
        this.playerAvatar = computed(() => {
            const player = this.player();
            if (!isCompleteParticipant(player)) return null;
            return player.avatar ? AVATAR_IMAGES_PATHS[player.avatar] : null;
        });

        this.attributeModifier = computed(() => {
            const player = this.player();
            return isCompleteParticipant(player) ? player.attributeModifier : null;
        });
        this.attributes = computed(() => {
            const player = this.player();
            return isCompleteParticipant(player) ? player.attributes : null;
        });
        this.attributeKeys = computed(() => {
            const attrs = this.attributes();
            return attrs ? Object.keys(attrs).map((key) => key as Attribute) : [];
        });

        this.isHost = computed(() => this.hostId() !== null && this.player().id === this.hostId());
        this.showRemoveButton = computed(() => this.isAdmin() && !this.isMe() && !this.isHost());
    }

    getAttributeValue(attribute: Attribute): number {
        const attrs = this.attributes();
        return attrs ? attrs[attribute] : 0;
    }

    getAttributeLabel(attribute: Attribute | null): string {
        if (!attribute) return '';
        return attribute.charAt(0).toUpperCase() + attribute.slice(1).toLowerCase();
    }

    onRemovePlayer(): void {
        this.removePlayer.emit(this.player().id);
    }
}
