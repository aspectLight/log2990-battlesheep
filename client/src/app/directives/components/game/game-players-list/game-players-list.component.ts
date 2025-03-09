import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { GamePlayerDisplayComponent } from '@app/directives/components/game/game-player-display/game-player-display.component';
import { GameInfoService } from '@app/services/game/state/game-info.service';

@Component({
    selector: 'app-game-players-list',
    imports: [CommonModule, GamePlayerDisplayComponent],
    templateUrl: './game-players-list.component.html',
    styleUrls: ['./game-players-list.component.scss'],
})
export class GamePlayersListComponent {
    readonly gameInfoService = inject(GameInfoService);
    readonly players = this.gameInfoService.opponentsInfoDisplay;
    readonly currentPlayerId = this.gameInfoService.currentPlayerId;
    readonly adminId = this.gameInfoService.adminId;
}
