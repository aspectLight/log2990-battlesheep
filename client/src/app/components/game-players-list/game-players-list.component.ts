import { CommonModule } from '@angular/common';
import { Component, Signal, inject } from '@angular/core';
import { GamePlayerDisplayComponent } from '@app/components/game-player-display/game-player-display.component';
import { Player } from '@app/interfaces/player.interface';
import { GamePlayerService } from '@app/services/game-player/game-player.service';
import { GameStateService } from '@app/services/game-state/game-state.service';

@Component({
    selector: 'app-game-players-list',
    imports: [CommonModule, GamePlayerDisplayComponent],
    templateUrl: './game-players-list.component.html',
    styleUrls: ['./game-players-list.component.scss'],
})
export class GamePlayersListComponent {
    readonly gamePlayerService = inject(GamePlayerService);
    readonly gameState = inject(GameStateService);

    readonly players: Signal<Player[]> = this.gamePlayerService.players;
    readonly currentPlayerId: Signal<string | undefined> = this.gameState.currentPlayerId;
    readonly myPlayerId: Signal<string | null> = this.gameState.myPlayerId;
    readonly adminId: Signal<string | undefined> = this.gameState.adminId;
}
