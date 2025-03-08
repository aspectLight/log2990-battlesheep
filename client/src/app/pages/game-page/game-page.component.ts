import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { GameActionsComponent } from '@app/components/game-actions/game-actions.component';
import { GameInventoryComponent } from '@app/components/game-inventory/game-inventory.component';
import { GameMessagesComponent } from '@app/components/game-messages/game-messages.component';
import { GameInfoPanelComponent } from '@app/components/game/game-info-panel/game-info-panel.component';
import { GamePlayerPanelComponent } from '@app/components/game/game-player-panel/game-player-panel.component';
import { GamePlayersListComponent } from '@app/components/game/game-players-list/game-players-list.component';
import { GameTimerComponent } from '@app/components/game/game-timer/game-timer.component';

@Component({
    selector: 'app-game-page',
    imports: [
        CommonModule,
        GameInfoPanelComponent,
        GamePlayerPanelComponent,
        GamePlayersListComponent,
        GameTimerComponent,
        GameInventoryComponent,
        GameMessagesComponent,
        GameActionsComponent,
    ],
    templateUrl: './game-page.component.html',
    styleUrls: ['./game-page.component.scss'],
})
export class GamePageComponent {}
