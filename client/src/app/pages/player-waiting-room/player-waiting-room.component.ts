import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { PlayerLobbyComponent } from '@app/components/player-lobby/player-lobby.component';
import { SocketService } from '@app/services/socket.service';

@Component({
    selector: 'app-admin-waiting-room',
    imports: [CommonModule, PlayerLobbyComponent],
    templateUrl: './player-waiting-room.component.html',
    styleUrl: './player-waiting-room.component.scss',
})
export class PlayerWaitingRoomPageComponent implements OnInit, OnDestroy {
    private sessionId = this.route.snapshot.paramMap.get('sessionId') ?? '';

    constructor(
        private socketService: SocketService,
        private route: ActivatedRoute,
    ) {}
    ngOnInit() {
        window.addEventListener('popstate', () => this.socketService.leaveSession(this.sessionId));
    }

    ngOnDestroy() {
        window.removeEventListener('popstate', () => console.log('popstate'));
    }
}
