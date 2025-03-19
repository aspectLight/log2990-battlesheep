import { CommonModule } from '@angular/common';
import { Component, computed } from '@angular/core';
import { GameStateService } from '@app/services/game-state/game-state.service';
import { GameSizeConverter } from '@app/utils/game-size.converter';

@Component({
    selector: 'app-game-info-panel',
    imports: [CommonModule],
    templateUrl: './game-info-panel.component.html',
    styleUrls: ['./game-info-panel.component.scss'],
})
export class GameInfoPanelComponent {
    readonly playerCount = this.gameStateService.playerCount;
    readonly currentPlayer = computed(() => this.gameStateService.currentPlayerName());

    readonly hasGameInfo = computed(() => Boolean(this.gameStateService.currentPlayerId()));
    readonly gameSize = computed(() => {
        const size = this.gameStateService.gameSize();
        if (!size) return '—';

        try {
            const numericSize = GameSizeConverter.toNumber(size);
            return `${numericSize} × ${numericSize}`;
        } catch {
            return size;
        }
    });

    constructor(private readonly gameStateService: GameStateService) {}
}
