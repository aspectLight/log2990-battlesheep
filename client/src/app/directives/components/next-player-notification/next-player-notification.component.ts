import { CommonModule } from '@angular/common';
import { Component, computed } from '@angular/core';
import { AVATAR_IMAGES_PATHS } from '@app/constants/images.constants';
import { NEXT_PLAYER_NOTIFICATION_INTERVAL } from '@app/constants/notification.constants';
import { Player } from '@app/interfaces/player.interface';
import { GameStateService } from '@app/services/game-info.service';
import { Avatar } from '@common/enums/avatar.enum';

@Component({
    selector: 'app-next-player-notification',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './next-player-notification.component.html',
    styleUrls: ['./next-player-notification.component.scss'],
})
export class NextPlayerNotificationComponent {
    readonly avatarPaths = AVATAR_IMAGES_PATHS;

    readonly showNotification = computed(() => {
        const remainingTime = this.gameState.timer();
        const { minValue, maxValue } = NEXT_PLAYER_NOTIFICATION_INTERVAL;
        return remainingTime <= maxValue && remainingTime > minValue;
    });

    readonly nextPlayer = computed(() => {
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

    readonly getAvatarPath = (player: Player | null | undefined): string => {
        return this.avatarPaths[player?.avatar as Avatar] || '';
    };
}
