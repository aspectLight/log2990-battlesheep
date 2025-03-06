import { CommonModule } from '@angular/common';
import { Component, Input } from '@angular/core';
import { SocketService } from '@app/services/socket.service';

@Component({
    selector: 'app-admin-lobby',
    imports: [CommonModule],
    templateUrl: './admin-lobby.component.html',
    styleUrl: './admin-lobby.component.scss',
})
export class AdminLobbyComponent {
    @Input() sessionId: string = '';
    players = this.socketService.players;

    constructor(private socketService: SocketService) {}

    handleButtonClick() {
        console.log(`🛑 Bouton cliqué pour le joueur ID: ${this.sessionId}`);
        this.socketService.leaveSession(this.sessionId);
    }
}
