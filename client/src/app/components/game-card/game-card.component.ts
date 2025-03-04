import { DatePipe } from '@angular/common';
import { Component, input } from '@angular/core';
import { GameDisplay } from '@app/shared/interfaces/game-edition/game.communication';

@Component({
    selector: 'app-game-card',
    imports: [DatePipe],
    templateUrl: './game-card.component.html',
    styleUrl: './game-card.component.scss',
})
export class GameCardComponent {
    gameDisplay = input.required<GameDisplay>();
    isAdmin = input<boolean>(false);
}
