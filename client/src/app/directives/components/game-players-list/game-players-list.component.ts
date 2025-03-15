import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { GamePlayerDisplayComponent } from '@app/directives/components/game-player-display/game-player-display.component';
import { GameStateService } from '@app/services/game-info.service';
import { GamePlayerService } from '@app/services/game-player.service';

@Component({
    selector: 'app-game-players-list',
    imports: [CommonModule, GamePlayerDisplayComponent],
    templateUrl: './game-players-list.component.html',
    styleUrls: ['./game-players-list.component.scss'],
})
export class GamePlayersListComponent {
    readonly gamePlayerService = inject(GamePlayerService);
    readonly gameState = inject(GameStateService);

    readonly players = this.gamePlayerService.players;
    readonly currentPlayerId = this.gameState.currentPlayerId;
    readonly myPlayerId = this.gameState.myPlayerId;
    readonly adminId = this.gameState.adminId;
}
