import { CommonModule } from '@angular/common';
import { Component, input } from '@angular/core';
import { Player } from '@app/interfaces/player.interface';

@Component({
    selector: 'app-game-player-display',
    imports: [CommonModule],
    templateUrl: './game-player-display.component.html',
    styleUrls: ['./game-player-display.component.scss'],
})
export class GamePlayerDisplayComponent {
    player = input.required<Player>();
    isCurrentPlayer = input<boolean>(false);
    isMyPlayer = input<boolean>(false);
    isAdmin = input<boolean>(false);
}
