import { Injectable } from '@angular/core';
import { Socket, io } from 'socket.io-client';
import { environment } from 'src/environments/environment';

@Injectable({
    providedIn: 'root',
})
export class SocketService {
    private socket: Socket;

    constructor() {
        this.socket = io(environment.serverUrl);
    }

    onDoorStateChanged(callback: (data: { position: { row: number; col: number }; newState: string }) => void) {
        this.socket.on('doorStateChanged', callback);
    }

    disconnect() {
        if (this.socket) {
            this.socket.disconnect();
        }
    }
}
