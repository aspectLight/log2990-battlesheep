import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { GameActionsComponent } from '@app/components/game-actions/game-actions.component';
import { GameCombatPanelComponent } from '@app/components/game-combat-panel/game-combat-panel.component';
import { GameGridComponent } from '@app/components/game-grid/game-grid.component';
import { GameInfoPanelComponent } from '@app/components/game-info-panel/game-info-panel.component';
import { GameInventoryComponent } from '@app/components/game-inventory/game-inventory.component';
import { GameMessagesComponent } from '@app/components/game-messages/game-messages.component';
import { GamePlayerPanelComponent } from '@app/components/game-player-panel/game-player-panel.component';
import { GamePlayersListComponent } from '@app/components/game-players-list/game-players-list.component';
import { GameTimerComponent } from '@app/components/game-timer/game-timer.component';
import { GameMessage } from '@app/interfaces/game-message.interface';
import { GameState } from '@app/interfaces/game-state.interface';
import { Player } from '@app/interfaces/player.interface';
import { GameService } from '@app/services/game.service';
import { Subscription } from 'rxjs';

@Component({
    selector: 'app-game-page',
    standalone: true,
    imports: [
        CommonModule,
        GameGridComponent,
        GameInfoPanelComponent,
        GamePlayerPanelComponent,
        GamePlayersListComponent,
        GameTimerComponent,
        GameCombatPanelComponent,
        GameInventoryComponent,
        GameMessagesComponent,
        GameActionsComponent,
    ],
    templateUrl: './game-page.component.html',
    styleUrls: ['./game-page.component.scss'],
})
export class GamePageComponent implements OnInit, OnDestroy {
    gameState: GameState | null = null;
    currentPlayer: Player | null = null;
    players: Player[] = [];
    messages: GameMessage[] = [];
    timer = 0;

    private subscriptions: Subscription[] = [];

    constructor(private gameService: GameService) {}

    ngOnInit(): void {
        this.subscribeToGameData();
    }

    ngOnDestroy(): void {
        this.subscriptions.forEach((subscription) => subscription.unsubscribe());
    }

    private subscribeToGameData(): void {
        this.subscriptions.push(
            this.gameService.gameState$.subscribe((gameState) => {
                this.gameState = gameState;
            }),

            this.gameService.currentPlayer$.subscribe((player) => {
                this.currentPlayer = player;
            }),

            this.gameService.players$.subscribe((players) => {
                this.players = players;
            }),

            this.gameService.messages$.subscribe((messages) => {
                this.messages = messages;
            }),

            this.gameService.timer$.subscribe((timer) => {
                this.timer = timer;
            }),
        );
    }
}
