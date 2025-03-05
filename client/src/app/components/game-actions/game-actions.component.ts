import { CommonModule } from '@angular/common';
import { Component, inject } from '@angular/core';
import { GameActionsService } from '@app/services/gameplay/game-actions.service';

@Component({
    selector: 'app-game-actions',
    imports: [CommonModule],
    templateUrl: './game-actions.component.html',
    styleUrls: ['./game-actions.component.scss'],
})
export class GameActionsComponent {
    private readonly gameActions = inject(GameActionsService);

    onEndTurn(): void {
        this.gameActions.endTurn();
    }

    onPerformAction(): void {
        this.gameActions.performAction();
    }

    onAbandonGame(): void {
        this.gameActions.abandonGame();
    }
}
