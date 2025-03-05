import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';

@Component({
    selector: 'app-game-inventory',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './game-inventory.component.html',
    styleUrls: ['./game-inventory.component.scss'],
})
export class GameInventoryComponent {
    @Input() inventory: string[] = [];
}
