import { CommonModule } from '@angular/common';
import { Component, input } from '@angular/core';
import { OpponentInfoDisplay } from '@app/shared/interfaces/sprint2';

@Component({
    selector: 'app-game-player-display',
    imports: [CommonModule],
    templateUrl: './game-player-display.component.html',
    styleUrls: ['./game-player-display.component.scss'],
})
export class GamePlayerDisplayComponent {
    player = input.required<OpponentInfoDisplay>();
    isCurrentTurn = input<boolean>(false);
    isAdmin = input<boolean>(false);
}
