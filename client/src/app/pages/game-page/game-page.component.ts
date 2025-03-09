import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { GameActionsComponent } from '@app/directives/components/game/game-actions/game-actions.component';
import { GameCanvasComponent } from '@app/directives/components/game/game-canvas/game-canvas.component';
import { GameInfoPanelComponent } from '@app/directives/components/game/game-info-panel/game-info-panel.component';
import { GamePlayerPanelComponent } from '@app/directives/components/game/game-player-panel/game-player-panel.component';
import { GamePlayersListComponent } from '@app/directives/components/game/game-players-list/game-players-list.component';
import { GameTimerComponent } from '@app/directives/components/game/game-timer/game-timer.component';

@Component({
    selector: 'app-game-page',
    imports: [
        CommonModule,
        GameInfoPanelComponent,
        GamePlayerPanelComponent,
        GamePlayersListComponent,
        GameTimerComponent,
        GameCanvasComponent,
        GameActionsComponent,
    ],
    templateUrl: './game-page.component.html',
    styleUrls: ['./game-page.component.scss'],
})
export class GamePageComponent {}
