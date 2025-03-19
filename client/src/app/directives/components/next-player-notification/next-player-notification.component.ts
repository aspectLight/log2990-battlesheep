/**
 * NextPlayerNotificationComponent displays a notification when it's almost
 * time for the next player's turn. It shows the upcoming player's avatar and name
 * within a specific time window.
 */
import { CommonModule } from '@angular/common';
import { Component, Signal, computed } from '@angular/core';
import { AVATAR_IMAGES_PATHS } from '@app/constants/images.constants';
import { NEXT_PLAYER_NOTIFICATION_INTERVAL } from '@app/constants/notification.constants';
import { Player } from '@app/interfaces/player.interface';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { Avatar } from '@common/enums/avatar.enum';

@Component({
    selector: 'app-next-player-notification',
    imports: [CommonModule],
    templateUrl: './next-player-notification.component.html',
    styleUrls: ['./next-player-notification.component.scss'],
})
export class NextPlayerNotificationComponent {
    readonly avatarImagePaths = AVATAR_IMAGES_PATHS;

    readonly showNotification: Signal<boolean> = computed(() => this.isInNotificationTimeWindow());

    readonly nextPlayer: Signal<Player | null | undefined> = computed(() => this.determineNextPlayer());

    constructor(private readonly gameState: GameStateService) {}

    getAvatarPath(player: Player | null | undefined): string {
        if (!player?.avatar) {
            return '';
        }
        return this.avatarImagePaths[player.avatar as Avatar] || '';
    }

    private isInNotificationTimeWindow(): boolean {
        const remainingTime = this.gameState.timer();
        const { minValue, maxValue } = NEXT_PLAYER_NOTIFICATION_INTERVAL;
        return remainingTime <= maxValue && remainingTime > minValue;
    }

    private determineNextPlayer(): Player | null | undefined {
        const nextPlayerId = this.gameState.nextPlayerId();
        if (!nextPlayerId) {
            return null;
        }

        if (nextPlayerId === this.gameState.myPlayerId()) {
            return this.gameState.myPlayer();
        }

        return this.findPlayerById(nextPlayerId);
    }

    private findPlayerById(playerId: string): Player | null {
        return this.gameState.otherPlayers().find((player) => player.id === playerId) || null;
    }
}
