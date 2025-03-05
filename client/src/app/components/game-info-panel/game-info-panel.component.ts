import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { GameInfoService } from '@app/services/gameplay/game-info.service';

@Component({
    selector: 'app-game-info-panel',
    imports: [CommonModule],
    templateUrl: './game-info-panel.component.html',
    styleUrls: ['./game-info-panel.component.scss'],
})
export class GameInfoPanelComponent {
    readonly gameInfoService = inject(GameInfoService);

    readonly gameInfo = this.gameInfoService.getGameInfoDisplay();
}
