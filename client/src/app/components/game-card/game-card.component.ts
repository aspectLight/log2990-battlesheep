import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { GameDisplayDto } from '@common/dto/game.dto';

@Component({
    selector: 'app-game-card',
    templateUrl: './game-card.component.html',
    styleUrl: './game-card.component.scss',
    imports: [CommonModule],
})
export class GameCardComponent {
    @Input() gameBlueprint: GameDisplayDto;
    @Input() isAdmin: boolean = false;
}
