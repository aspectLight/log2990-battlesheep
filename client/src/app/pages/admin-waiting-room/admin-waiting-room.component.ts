import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';

interface Player {
    name: string;
    avatar: string;
}

@Component({
    selector: 'app-admin-waiting-room',
    imports: [CommonModule],
    templateUrl: './admin-waiting-room.component.html',
    styleUrl: './admin-waiting-room.component.scss',
})
export class AdminWaitingRoomPageComponent {
    players: Player[] = [
        { name: 'Ilyes', avatar: 'assets/goku.png' },
        { name: 'Naruto', avatar: 'assets/naruto.png' },
    ];

    addPlayer(player: Player) {
        this.players.push(player);
    }
}
