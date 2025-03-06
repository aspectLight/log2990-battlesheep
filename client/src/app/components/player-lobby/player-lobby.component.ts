import { CommonModule } from '@angular/common';
import { Component } from '@angular/core';
import { SocketService } from '@app/services/socket.service';

@Component({
    selector: 'app-player-lobby',
    imports: [CommonModule],
    templateUrl: './player-lobby.component.html',
    styleUrl: './player-lobby.component.scss',
})
export class PlayerLobbyComponent {
    players = this.sessionPlayersService.players;
    constructor(private sessionPlayersService: SocketService) {}
}
