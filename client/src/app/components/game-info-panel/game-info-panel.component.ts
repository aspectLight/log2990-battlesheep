import { CommonModule } from '@angular/common';
import { Component, computed } from '@angular/core';
import { MatIconModule } from '@angular/material/icon';
import { GAME_SIZE_MAP } from '@app/constants/game-size.constants';
import { GameStateService } from '@app/services/game-state/game-state.service';

@Component({
    selector: 'app-game-info-panel',
    imports: [CommonModule, MatIconModule],
    templateUrl: './game-info-panel.component.html',
    styleUrls: ['./game-info-panel.component.scss'],
})
export class GameInfoPanelComponent {
    readonly hasGameInfo = computed(() => Boolean(this.gameStateService.currentPlayerId()));
    readonly gameSize = computed(() => {
        const size = this.gameStateService.gameSize();
        if (!size) return '—';

        try {
            const numericSize = GAME_SIZE_MAP[size];
            if (!numericSize) {
                return size;
            }
            return `${numericSize} × ${numericSize}`;
        } catch {
            return size;
        }
    });
    readonly playerCount = computed(() => this.gameStateService.playerCount());
    readonly currentPlayer = computed(() => this.gameStateService.currentPlayerName());

    constructor(private readonly gameStateService: GameStateService) {}
}
