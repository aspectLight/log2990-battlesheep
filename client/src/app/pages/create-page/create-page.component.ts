import { CommonModule } from '@angular/common'; // ✅ Import CommonModule
import { Component } from '@angular/core';
import { Router } from '@angular/router';
import { SocketService } from '@app/services/socket.service';
import { SessionCreatedDto, WsResponse } from '@common/dtos/session/join-session.dto';

@Component({
    selector: 'app-create-page',
    imports: [CommonModule],
    templateUrl: './create-page.component.html',
    styleUrl: './create-page.component.scss',
})
export class CreatePageComponent {
    errorMessage: string | null = null;

    constructor(
        private socketService: SocketService,
        private router: Router,
    ) {}

    createSession() {
        this.errorMessage = null;
        console.log('Received response:');

        this.socketService.createSession({ adminName: 'Ilyes', adminAvatar: 'Goku' });

        this.socketService.onSessionCreated().subscribe((response: WsResponse<SessionCreatedDto>) => {
            if (response.success) {
                this.router.navigate(['/admin-waiting-room']);
            } else {
                this.errorMessage = response.message;
            }
        });
    }
}
