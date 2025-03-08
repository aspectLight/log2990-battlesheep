import { CommonModule } from '@angular/common';
import { Component, computed, inject } from '@angular/core';
import { GameInfoService } from '@app/services/game/state/game-info.service';

@Component({
    selector: 'app-game-info-panel',
    imports: [CommonModule],
    templateUrl: './game-info-panel.component.html',
    styleUrls: ['./game-info-panel.component.scss'],
})
export class GameInfoPanelComponent {
    readonly hasGameInfo = computed(() => Boolean(this.gameInfoBase()));

    readonly gameSize = computed(() => {
        const info = this.gameInfoBase();
        return info?.size ?? '—';
    });

    readonly playerCount = computed(() => {
        const info = this.gameInfoBase();
        return info?.numberOfPlayers ?? 0;
    });

    readonly currentPlayer = computed(() => {
        const info = this.gameInfoBase();
        return info?.currentPlayerName ?? '—';
    });

    private readonly gameInfoService = inject(GameInfoService);

    private readonly gameInfoBase = this.gameInfoService.gameInfoDisplay;
}
