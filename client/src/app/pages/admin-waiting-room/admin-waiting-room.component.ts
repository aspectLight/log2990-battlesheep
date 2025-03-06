import { CommonModule } from '@angular/common';
import { Component, OnDestroy, OnInit } from '@angular/core';
import { ActivatedRoute } from '@angular/router';
import { AdminLobbyComponent } from '@app/components/admin-lobby/admin-lobby.component';
import { SocketService } from '@app/services/socket.service';

@Component({
    selector: 'app-admin-waiting-room',
    imports: [CommonModule, AdminLobbyComponent],
    templateUrl: './admin-waiting-room.component.html',
    styleUrl: './admin-waiting-room.component.scss',
})
export class AdminWaitingRoomPageComponent implements OnInit, OnDestroy {
    sessionId = this.route.snapshot.paramMap.get('sessionId') ?? '';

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
