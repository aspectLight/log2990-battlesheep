import { CommonModule } from '@angular/common';
import { Component, input } from '@angular/core';
import { DiceTypeOverview } from '@app/enums/game.enum';

@Component({
    selector: 'app-dice',
    imports: [CommonModule],
    templateUrl: './dice.component.html',
    styleUrl: './dice.component.scss',
})
export class DiceComponent {
    readonly diceTypeOverview = DiceTypeOverview;
    type = input<DiceTypeOverview>(DiceTypeOverview.D4);
}
