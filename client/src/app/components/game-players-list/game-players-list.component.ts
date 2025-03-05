import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { Player } from '@app/interfaces/player.interface';

@Component({
    selector: 'app-game-players-list',
    standalone: true,
    imports: [CommonModule],
    templateUrl: './game-players-list.component.html',
    styleUrls: ['./game-players-list.component.scss'],
})
export class GamePlayersListComponent {
    @Input() players: Player[] = [];
}
