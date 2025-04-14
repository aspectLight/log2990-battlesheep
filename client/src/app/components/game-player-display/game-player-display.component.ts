import { CommonModule } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { AVATAR_IMAGES_PATHS } from '@app/constants/images.constants';
import { Player } from '@app/interfaces/player/player-state.interface';
import { GamePlayerService } from '@app/services/game-player/game-player.service';

@Component({
    selector: 'app-game-player-display',
    imports: [CommonModule],
    templateUrl: './game-player-display.component.html',
    styleUrls: ['./game-player-display.component.scss'],
})
export class GamePlayerDisplayComponent {
    readonly player = input.required<Player>();
    readonly isCurrentPlayer = input<boolean>(false);
    readonly isMyPlayer = input<boolean>(false);
    readonly isAdmin = input<boolean>(false);

    readonly isThreat = computed(() => {
        const players = this.gamePlayerService.players();
        if (!players.length) return false;

        const maxWins = Math.max(...players.map((p) => p.combatsWon));

        return this.player().combatsWon === maxWins && maxWins > 0;
    });

    private readonly avatarImageUrl = computed(() => {
        const avatar = this.player().avatar;
        return avatar ? AVATAR_IMAGES_PATHS[avatar] : null;
    });

    constructor(private readonly gamePlayerService: GamePlayerService) {}

    getAvatarStyle(): Record<string, string> {
        const url = this.avatarImageUrl();
        return url ? { backgroundImage: `url(${url})` } : {};
    }
}
