import { Injectable, OnDestroy } from '@angular/core';
import { SocketClientService } from '@app/services/communication/socket-client.service';
@Injectable({
    providedIn: 'root',
})
export class GameSessionService implements OnDestroy {
    constructor(private readonly socketClient: SocketClientService) {}

    connect(): void {
        this.socketClient.connect();
    }

    disconnect(): void {
        this.socketClient.disconnect();
    }

    isConnected(): boolean {
        return this.socketClient.isSocketAlive();
    }

    ngOnDestroy(): void {
        this.disconnect();
    }
}
