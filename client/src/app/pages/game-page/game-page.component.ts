import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { GameCanvasComponent } from '@app/directives/components/game-canvas/game-canvas.component';
import { GameInfoPanelComponent } from '@app/directives/components/game-info-panel/game-info-panel.component';
import { GamePlayerPanelComponent } from '@app/directives/components/game-player-panel/game-player-panel.component';
import { GamePlayersListComponent } from '@app/directives/components/game-players-list/game-players-list.component';
import { GameTimerComponent } from '@app/directives/components/game-timer/game-timer.component';

@Component({
    selector: 'app-game-page',
    imports: [CommonModule, GameInfoPanelComponent, GamePlayerPanelComponent, GamePlayersListComponent, GameTimerComponent, GameCanvasComponent],
    templateUrl: './game-page.component.html',
    styleUrls: ['./game-page.component.scss'],
})
export class GamePageComponent {}
