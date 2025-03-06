import { CommonModule } from '@angular/common'; // ✅ Import CommonModule
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { SocketService } from '@app/services/socket.service';

@Component({
    selector: 'app-create-page',
    imports: [CommonModule],
    templateUrl: './create-page.component.html',
    styleUrl: './create-page.component.scss',
})
export class CreatePageComponent {
    constructor(
        private readonly socketService: SocketService,
        private readonly router: Router,
    ) {}

    createSession() {
        this.socketService.createSession({ adminName: 'Ilyes', adminAvatar: 'Goku' });
        this.socketService.onSessionCreated().subscribe((response) => {
            this.router.navigate(['/admin-waiting-room', response.sessionId]);
        });
    }
}
