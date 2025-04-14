import { CommonModule } from '@angular/common';
import { Component, Signal, computed } from '@angular/core';
import { AVATAR_IMAGES_PATHS } from '@app/constants/images.constants';
import { NEXT_PLAYER_NOTIFICATION_INTERVAL } from '@app/constants/notification.constants';
import { Player } from '@app/interfaces/player/player-state.interface';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { Avatar } from '@common/enums/avatar.enum';

@Component({
    selector: 'app-next-player-notification',
    imports: [CommonModule],
    templateUrl: './next-player-notification.component.html',
    styleUrls: ['./next-player-notification.component.scss'],
})
export class NextPlayerNotificationComponent {
    readonly showNotification: Signal<boolean> = computed(() => {
        const remainingTime = this.gameState.timer();
        const { minValue, maxValue } = NEXT_PLAYER_NOTIFICATION_INTERVAL;
        return remainingTime <= maxValue && remainingTime > minValue;
    });

    readonly nextPlayer: Signal<Player | null | undefined> = computed(() => {
        const nextPlayerId = this.gameState.nextPlayerId();
        if (!nextPlayerId) return null;

        const players = this.gameState.otherPlayers();
        const myPlayerId = this.gameState.myPlayerId();

        if (nextPlayerId === myPlayerId) {
            return this.gameState.myPlayer();
        }

        return players.find((player) => player.id === nextPlayerId) || null;
    });

    constructor(private readonly gameState: GameStateService) {}

    getAvatarPath(player: Player | null | undefined): string {
        if (!player || player.avatar === undefined) return '';
        return AVATAR_IMAGES_PATHS[player.avatar as Avatar] || '';
    }
}
