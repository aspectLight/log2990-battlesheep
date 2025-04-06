import { CommonModule } from '@angular/common';
import { Component, computed, input } from '@angular/core';
import { Player } from '@app/interfaces/player.interface';
import { GamePlayerService } from '@app/services/game-player/game-player.service';

@Component({
    selector: 'app-game-player-display',
    imports: [CommonModule],
    templateUrl: './game-player-display.component.html',
    styleUrls: ['./game-player-display.component.scss'],
})
export class GamePlayerDisplayComponent {
    player = input.required<Player>();
    isCurrentPlayer = input<boolean>(false);
    isMyPlayer = input<boolean>(false);
    isAdmin = input<boolean>(false);

    isThreat = computed(() => {
        const players = this.gamePlayerService.players();
        if (!players.length) return false;

        const maxWins = Math.max(...players.map((p) => p.combatsWon));

        return this.player().combatsWon === maxWins && maxWins > 0;
    });

    constructor(private readonly gamePlayerService: GamePlayerService) {}
}
