import { Component, Input } from '@angular/core';
import { GameDisplay } from '@app/shared/interfaces/game-display/game.display';

@Component({
    selector: 'app-game-card',
    imports: [],
    templateUrl: './game-card.component.html',
    styleUrl: './game-card.component.scss',
})
export class GameCardComponent {
    @Input() gameDisplay: GameDisplay;
    @Input() isAdmin: boolean = false;
}
