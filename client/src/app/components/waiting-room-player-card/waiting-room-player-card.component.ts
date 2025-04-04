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
        this.player = this.createPlayerSignal();
        this.isComplete = this.createIsCompleteSignal();
        this.playerName = this.createPlayerNameSignal();
        this.playerAvatar = this.createPlayerAvatarSignal();
        this.attributeModifier = this.createAttributeModifierSignal();
        this.attributes = this.createAttributesSignal();
        this.attributeKeys = this.createAttributeKeysSignal();
        this.isHost = this.createIsHostSignal();
        this.showRemoveButton = this.createShowRemoveButtonSignal();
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

    private createPlayerSignal(): Signal<LobbyParticipant> {
        return computed(() => this.playerData());
    }

    private createIsCompleteSignal(): Signal<boolean> {
        return computed(() => isCompleteParticipant(this.player()));
    }

    private createPlayerNameSignal(): Signal<string> {
        return computed(() => {
            const player = this.player();
            return isCompleteParticipant(player) ? player.name : PLAYER_LABELS.waitingPlayer;
        });
    }

    private createPlayerAvatarSignal(): Signal<string | null> {
        return computed(() => {
            const player = this.player();
            if (!isCompleteParticipant(player)) return null;
            return player.avatar ? AVATAR_IMAGES_PATHS[player.avatar] : null;
        });
    }

    private createAttributeModifierSignal(): Signal<Attribute | null> {
        return computed(() => {
            const player = this.player();
            return isCompleteParticipant(player) ? player.attributeModifier : null;
        });
    }

    private createAttributesSignal(): Signal<Record<Attribute, number> | null> {
        return computed(() => {
            const player = this.player();
            return isCompleteParticipant(player) ? player.attributes : null;
        });
    }

    private createAttributeKeysSignal(): Signal<Attribute[]> {
        return computed(() => {
            const attrs = this.attributes();
            return attrs ? Object.keys(attrs).map((key) => key as Attribute) : [];
        });
    }

    private createIsHostSignal(): Signal<boolean> {
        return computed(() => this.hostId() !== null && this.player().id === this.hostId());
    }

    private createShowRemoveButtonSignal(): Signal<boolean> {
        return computed(() => this.isAdmin() && !this.isMe() && !this.isHost());
    }
}
