import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { GameStateService } from '@app/services/game-info.service';

@Component({
    selector: 'app-game-info-panel',
    imports: [CommonModule],
    templateUrl: './game-info-panel.component.html',
    styleUrls: ['./game-info-panel.component.scss'],
})
export class GameInfoPanelComponent {
    readonly hasGameInfo = computed(() => Boolean(this.gameStateService.currentPlayerId()));
    readonly gameSize = computed(() => '—');
    readonly playerCount = computed(() => this.gameStateService.playerCount());
    readonly currentPlayer = computed(() => this.gameStateService.currentPlayerName());

    private readonly gameStateService = inject(GameStateService);
}
