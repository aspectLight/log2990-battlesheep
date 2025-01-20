import { Component, Input } from '@angular/core';
import { GameBlueprintDTO } from '@common/dtos/game/game-blueprint.dto';

@Component({
    selector: 'app-game-card',
    templateUrl: './game-card.component.html',
    styleUrl: './game-card.component.scss',
})
export class GameCardComponent {
    @Input() gameBlueprint: GameBlueprintDTO;
}
