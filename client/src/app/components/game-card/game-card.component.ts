import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { Game } from '@app/interfaces/game';

@Component({
    selector: 'app-game-card',
    templateUrl: './game-card.component.html',
    styleUrl: './game-card.component.scss',
    imports: [CommonModule],
})
export class GameCardComponent {
    @Input() gameBlueprint: Game;
    @Input() isAdmin: boolean = false;
}
